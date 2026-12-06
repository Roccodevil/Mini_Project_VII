from livekit.api import LiveKitAPI, AccessToken, VideoGrants, CreateRoomRequest

from ..config import settings


def create_room(room_name: str) -> None:
    lk = LiveKitAPI(
        url=settings.LIVEKIT_URL,
        api_key=settings.LIVEKIT_API_KEY,
        api_secret=settings.LIVEKIT_API_SECRET,
    )
    lk.room.create_room(CreateRoomRequest(name=room_name))


def create_token(room_name: str, identity: str, name: str) -> str:
    token = (
        AccessToken(settings.LIVEKIT_API_KEY, settings.LIVEKIT_API_SECRET)
        .with_identity(identity)
        .with_name(name)
        .with_grants(VideoGrants(room_join=True, room=room_name))
        .to_jwt()
    )
    return token
