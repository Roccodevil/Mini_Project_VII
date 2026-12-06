from apscheduler.schedulers.asyncio import AsyncIOScheduler

scheduler = AsyncIOScheduler()


async def weekly_memory_rollup() -> None:
    # Placeholder hook for weekly memory summarization work.
    return None


def start_scheduler() -> None:
    if not scheduler.running:
        scheduler.add_job(weekly_memory_rollup, "cron", day_of_week="sun", hour=23, minute=0)
        scheduler.start()
