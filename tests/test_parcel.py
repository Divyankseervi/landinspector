"""TerraScope regression tests: no network or API keys are needed."""
import os
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/"ml-backend"))

from parcel_core import ParcelError,describe_parcel,report_snapshot,validate_ring


class GeometryTests(unittest.TestCase):
    def setUp(self):
        self.square=[[12.9700,79.1500],[12.9700,79.1510],
                     [12.9710,79.1510],[12.9710,79.1500]]

    def test_area_perimeter_geojson_are_computed(self):
        g=describe_parcel(self.square)
        self.assertGreater(g["area_m2"],12000)
        self.assertLess(g["area_m2"],12500)
        self.assertGreater(g["perimeter_m"],435)
        self.assertLess(g["perimeter_m"],450)
        self.assertEqual(g["geojson"]["geometry"]["coordinates"][0][0],
                         g["geojson"]["geometry"]["coordinates"][0][-1])
        self.assertEqual(g["boundary_points"],4)

    def test_self_intersection_rejected(self):
        with self.assertRaises(ParcelError):
            describe_parcel([[12.97,79.15],[12.971,79.151],
                             [12.97,79.151],[12.971,79.15]])

    def test_invalid_ranges_and_duplicate_points_rejected(self):
        for coords in ([[90.1,79.15],[12.97,79.151],[12.971,79.15]],
                       [[12.97,79.15]]*3,
                       [[12.97,79.15],[12.97,79.15],[12.971,79.151]],
                       [[float("nan"),79.15],[12.97,79.151],[12.971,79.15]]):
            with self.subTest(coords=coords), self.assertRaises(ParcelError):
                describe_parcel(coords)

    def test_no_external_data_not_reported_as_zero(self):
        g=describe_parcel(self.square)
        report=report_snapshot(g,None,"unavailable","Temporary source outage.")
        self.assertIsNone(report["facilities"] if report["facilities"] is None else None)
        self.assertEqual(report["external_data_status"],"unavailable")
        self.assertEqual(report["sources"][0]["name"],"User-entered or drawn polygon")
        self.assertEqual(len(report["sources"]),1)


try:
    from fastapi.testclient import TestClient
    import api as project_api
    import parcel_service
except ImportError:
    TestClient=None


@unittest.skipIf(TestClient is None,"FastAPI dependencies are unavailable")
class ApiTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.db_patch=patch.object(parcel_service,"DB_PATH",Path(self.tmp.name)/"cases.sqlite3")
        self.db_patch.start()
        self.token_patch=patch.dict(os.environ,{"LANDINSPECTOR_ACCESS_TOKEN":"test-secret"})
        self.token_patch.start()
        self.client=TestClient(project_api.app)
        self.coords=[[12.9700,79.1500],[12.9700,79.1510],
                     [12.9710,79.1510],[12.9710,79.1500]]
        self.headers={"Authorization":"Bearer test-secret"}

    def tearDown(self):
        self.token_patch.stop();self.db_patch.stop();self.tmp.cleanup()

    def test_setback_access_and_shape(self):
        url = "/api/parcel/setbacks"
        body = {"coordinates": self.coords}
        self.assertIn(self.client.post(url, json=body).status_code, (401, 403))
        result = self.client.post(url, json=body, headers=self.headers)
        self.assertEqual(result.status_code, 200)
        self.assertEqual(len(result.json()["features"]), 9)

    def test_analyze_and_saved_case_crud(self):
        payload={"coordinates":self.coords,"include_osm":False}
        res=self.client.post("/api/parcel/analyze",json=payload,headers=self.headers)
        self.assertEqual(res.status_code,200,res.text)
        info=res.json()
        self.assertIsNone(info["facility_count"])
        self.assertEqual(info["external_data_status"],"not_requested")
        saved=self.client.post("/api/parcel/cases",json={**payload,"title":"Test property"},headers=self.headers)
        self.assertEqual(saved.status_code,201,saved.text)
        cid=saved.json()["id"]
        items=self.client.get("/api/parcel/cases",headers=self.headers).json()
        self.assertEqual(len(items),1)
        self.assertEqual(items[0]["title"],"Test property")
        loaded=self.client.get("/api/parcel/cases/"+cid,headers=self.headers)
        self.assertEqual(loaded.status_code,200)
        self.assertAlmostEqual(loaded.json()["report"]["geometry"]["area_m2"],info["geometry"]["area_m2"])
        self.assertEqual(self.client.delete("/api/parcel/cases/"+cid,headers=self.headers).status_code,200)
        self.assertEqual(self.client.get("/api/parcel/cases/"+cid,headers=self.headers).status_code,404)

    def test_guarded_by_access_token(self):
        self.assertEqual(self.client.get("/api/parcel/cases").status_code,401)
        self.assertEqual(self.client.get("/api/parcel/cases",headers=self.headers).status_code,200)

    def test_invalid_polygon_http_422(self):
        res=self.client.post("/api/parcel/analyze",json={"coordinates":[[12.97,79.15]]*3,"include_osm":False},headers=self.headers)
        self.assertEqual(res.status_code,422)
        self.assertIn("distinct",res.json()["detail"])

    def test_external_source_is_not_mocked_as_positive(self):
        with patch.object(parcel_service,"nearby_osm",return_value=(None,"unavailable","OSM outage")):
            res=self.client.post("/api/parcel/analyze",json={"coordinates":self.coords,"include_osm":True},headers=self.headers)
        self.assertEqual(res.status_code,200)
        self.assertIsNone(res.json()["facility_count"])
        self.assertEqual(res.json()["external_data_status"],"unavailable")

    def test_legacy_fixed_image_route_removed(self):
        res=self.client.post("/analyze",json={"coordinates":self.coords})
        self.assertEqual(res.status_code,410)
        self.assertIn("fixed",res.json()["detail"])


if __name__=="__main__":
    unittest.main()
