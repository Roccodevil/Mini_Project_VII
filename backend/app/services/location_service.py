import math
from typing import Dict, List


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    R = 6371.0
    lat1, lon1, lat2, lon2 = map(math.radians, [lat1, lon1, lat2, lon2])
    dlat = lat2 - lat1
    dlon = lon2 - lon1
    a = math.sin(dlat / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon / 2) ** 2
    return 2 * R * math.asin(math.sqrt(a))


def filter_by_radius(user_lat: float, user_lng: float, points: List[Dict], radius_km: float) -> List[Dict]:
    out = []
    for point in points:
        distance = haversine_km(user_lat, user_lng, point["lat"], point["lng"])
        if distance <= radius_km:
            item = {**point, "distance_km": round(distance, 2)}
            out.append(item)
    return sorted(out, key=lambda x: x["distance_km"])
