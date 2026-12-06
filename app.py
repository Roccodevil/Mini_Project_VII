import os
import datetime as _dt

import gradio as gr
from groq import Groq

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
GROQ_MODEL = os.getenv("GROQ_MODEL", "llama-3.1-8b-instant")

_client = None


def _groq():
    global _client
    if _client is None:
        if not GROQ_API_KEY:
            return None
        _client = Groq(api_key=GROQ_API_KEY)
    return _client


WELLNESS_SYSTEM = (
    "You are HealthAI, a friendly wellness companion. "
    "Give concise, practical health and fitness advice. "
    "Encourage healthy habits, hydration, movement, and rest. "
    "Do not give medical diagnoses; suggest consulting a professional for serious concerns."
)

DEFAULT_ROUTINE = [
    ("Morning walk", "30 minutes brisk walk", False),
    ("Protein breakfast", "Oats, eggs and fruit", False),
    ("Post-lunch walk", "10 minutes", False),
    ("Workout", "Chest and triceps", False),
    ("Meditation", "10 minutes guided", False),
    ("Sleep", "No screens before bed", False),
]


def wellness_chat(message, history):
    client = _groq()
    if client is None:
        return history + [[message, "GROQ_API_KEY is not set on this Space. Add it in Settings → Secrets to enable AI chat."]]
    messages = [{"role": "system", "content": WELLNESS_SYSTEM}]
    for user_msg, bot_msg in history:
        messages.append({"role": "user", "content": user_msg})
        messages.append({"role": "assistant", "content": bot_msg})
    messages.append({"role": "user", "content": message})
    try:
        resp = client.chat.completions.create(
            model=GROQ_MODEL,
            messages=messages,
            temperature=0.4,
            max_tokens=800,
        )
        reply = resp.choices[0].message.content
    except Exception as exc:  # noqa: BLE001
        reply = f"Error reaching Groq: {exc}"
    history = history + [[message, reply]]
    return history, ""


def toggle_routine(state, idx, checked):
    state = list(state)
    state[idx] = (state[idx][0], state[idx][1], bool(checked))
    return state


def reset_routine():
    return [(title, desc, False) for title, desc, _ in DEFAULT_ROUTINE]


def routine_summary(state):
    done = sum(1 for _, _, c in state if c)
    total = len(state)
    pct = int(round(100 * done / total)) if total else 0
    return f"{done}/{total} goals completed  ({pct}%)"


def dashboard_stats(state):
    done = sum(1 for _, _, c in state if c)
    total = len(state)
    now = _dt.datetime.now().strftime("%A, %d %b %Y")
    return f"Date: {now}\nRoutine: {done}/{total} complete\nStreak: 14 days\nWater: 2.1L / 3L target\nSleep: 7h last night"


def build_ui():
    with gr.Blocks(title="HealthAI — Wellness Companion") as demo:
        gr.Markdown("# HealthAI\nRoutine tracking, AI wellness guidance, and health coaching.")

        with gr.Tab("AI Wellness Chat"):
            gr.Markdown("Chat with HealthAI about fitness, nutrition, sleep, and recovery.")
            chatbot = gr.Chatbot(label="HealthAI", height=400)
            msg = gr.Textbox(placeholder="Ask about workouts, diet, sleep...", show_label=False)
            clear = gr.Button("Clear chat")
            msg.submit(wellness_chat, [msg, chatbot], [chatbot, msg])
            clear.click(lambda: [], None, chatbot)

        with gr.Tab("Daily Routine"):
            gr.Markdown("Check off your daily goals.")
            routine_state = gr.State(value=[(t, d, False) for t, d, _ in DEFAULT_ROUTINE])
            with gr.Column():
                for i, (title, desc, _) in enumerate(DEFAULT_ROUTINE):
                    cb = gr.Checkbox(label=title, info=desc, value=False)
                    cb.change(
                        toggle_routine,
                        inputs=[routine_state, gr.Number(i, precision=0, visible=False), cb],
                        outputs=routine_state,
                    )
                summary = gr.Markdown(routine_summary([(t, d, False) for t, d, _ in DEFAULT_ROUTINE]))
                routine_state.change(routine_summary, inputs=routine_state, outputs=summary)
                reset_btn = gr.Button("Reset routine")
                reset_btn.click(reset_routine, None, routine_state)

        with gr.Tab("Dashboard"):
            gr.Markdown("Your wellness overview at a glance.")
            stats = gr.Markdown(dashboard_stats([(t, d, False) for t, d, _ in DEFAULT_ROUTINE]))
            demo.load(lambda: dashboard_stats([]), None, stats, every=10)

        gr.Markdown(
            "*Not a substitute for professional medical advice. Consult a clinician for health concerns.*"
        )

    return demo


demo = build_ui()

if __name__ == "__main__":
    demo.launch()
