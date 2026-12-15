import math
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "ml-backend"))
from parcel_core import EARTH_M, ParcelError
from setbacks import scenarios


def metres(vertices):
    return [[math.degrees(y / EARTH_M), math.degrees(x / EARTH_M)] for x, y in vertices]


class SetbackTests(unittest.TestCase):
    def test_rectangle(self):
        ring = metres([(0,-20),(80,-20),(80,20),(0,20)])
        rows = scenarios(ring)["features"]
        self.assertEqual(rows[2]["properties"]["remaining_m2"], 2100)
        self.assertEqual(rows[4]["properties"]["remaining_m2"], 1200)
        self.assertIsNone(rows[6]["geometry"])
        self.assertEqual(rows[0]["geometry"]["coordinates"][0][0][1], ring[1][::-1])
        areas = [f["properties"]["remaining_m2"] for f in rows]
        self.assertEqual(areas, sorted(areas, reverse=True))

    def test_neck_splits(self):
        ring = metres([(0,0),(40,0),(40,16),(60,16),(60,0),(100,0),
                       (100,40),(60,40),(60,24),(40,24),(40,40),(0,40)])
        for points in (ring, ring[::-1]):
            rows = scenarios(points)["features"]
            self.assertEqual(rows[1]["properties"]["pieces"], 1)
            self.assertEqual(rows[2]["properties"]["pieces"], 2)

    def test_crossing(self):
        with self.assertRaises(ParcelError):
            scenarios([[0,0],[.01,.01],[0,.01],[.01,0]])
