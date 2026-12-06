import socketio

sio = socketio.AsyncServer(async_mode="asgi", cors_allowed_origins="*")


@sio.event
async def connect(sid, environ, auth=None):
    await sio.emit("connection", {"status": "connected", "sid": sid}, room=sid)
    return True


@sio.event
async def disconnect(sid):
    pass


@sio.event
async def join_room(sid, room):
    await sio.enter_room(sid, room)
    await sio.emit("room_joined", {"room": room, "sid": sid}, room=sid)


@sio.event
async def leave_room(sid, room):
    await sio.leave_room(sid, room)
    await sio.emit("room_left", {"room": room, "sid": sid}, room=sid)


@sio.event
async def chat_message(sid, data):
    room = data.get("room")
    if room:
        await sio.emit("chat_message", data, room=room)


@sio.event
async def typing(sid, data):
    room = data.get("room")
    if room:
        await sio.emit("typing", data, room=room)


@sio.event
async def emergency_alert(sid, data):
    await sio.emit("emergency_alert", data, broadcast=True)


@sio.event
async def emergency_location(sid, data):
    room = data.get("room")
    if room:
        await sio.emit("emergency_location", data, room=room)


@sio.event
async def emergency_call_offer(sid, data):
    room = data.get("room")
    if room:
        await sio.emit("emergency_call_offer", data, room=room)


@sio.event
async def emergency_call_answer(sid, data):
    room = data.get("room")
    if room:
        await sio.emit("emergency_call_answer", data, room=room)


@sio.event
async def emergency_ice_candidate(sid, data):
    room = data.get("room")
    if room:
        await sio.emit("emergency_ice_candidate", data, room=room)


@sio.event
async def emergency_call_end(sid, data):
    room = data.get("room")
    if room:
        await sio.emit("emergency_call_end", data, room=room)


async def emit_to_user(user_id: str, event: str, payload: dict):
    await sio.emit(event, payload, room=user_id)


async def emit_to_room(room: str, event: str, payload: dict):
    await sio.emit(event, payload, room=room)
