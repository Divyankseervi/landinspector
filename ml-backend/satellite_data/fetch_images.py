import os
import ee

GEE_PROJECT_ID = os.environ.get("GEE_PROJECT_ID", "")
if not GEE_PROJECT_ID:
    print("⚠️  WARNING: GEE_PROJECT_ID not set. Satellite imagery features will not work.")

ee.Initialize(project=GEE_PROJECT_ID)

def get_image(region, start_date, end_date):
    collection = (
        ee.ImageCollection("COPERNICUS/S2_SR_HARMONIZED")
        .filterBounds(region)
        .filterDate(start_date, end_date)
        .filter(ee.Filter.lt("CLOUDY_PIXEL_PERCENTAGE", 20))
        .sort("CLOUDY_PIXEL_PERCENTAGE")
    )

    image = collection.first().select(["B4", "B3", "B2"])

    url = image.getThumbURL({
        "region": region,
        "dimensions": 512,
        "min": 0,
        "max": 3000,
    })

    return url
