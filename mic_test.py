import speech_recognition as sr
import requests

r = sr.Recognizer()

print("🎙️ RESQMAP MICROPHONE")
print("Speak your emergency report...")

try:

    with sr.Microphone(device_index=1) as source:

        print("🔧 Calibrating microphone...")
        r.adjust_for_ambient_noise(source, duration=1)

        print("🎙️ LISTENING...")
        
        audio = r.listen(
            source,
            timeout=15,
            phrase_time_limit=15
        )

    print("🤖 Converting speech to text...")

    text = r.recognize_google(audio)

    print()
    print("📝 TRANSCRIPT:")
    print(text)

    print()
    print("📡 Sending report to ResQMap AI...")

    response = requests.post(
        "http://127.0.0.1:5000/api/live-report",
        json={
            "text": text
        },
        timeout=10
    )

    print()
    print("🤖 AI RESULT:")
    print("Status code:", response.status_code)

    try:
        result = response.json()

        print()
        print("🚨 INCIDENT:")
        print(result.get("incident"))

        print()
        print("🧠 ANALYSIS:")
        print(result.get("analysis"))

        print()
        print("⚠️ CONFLICT:")
        print(result.get("conflict"))

    except ValueError:

        print("❌ Server did not return JSON.")
        print(response.text)


except sr.UnknownValueError:

    print("❌ Could not understand the speech.")

except sr.RequestError as e:

    print("❌ Speech recognition error:")
    print(e)

except requests.exceptions.ConnectionError:

    print("❌ ResQMap Flask server is not running.")

    print("Start Terminal 1 with:")
    print("python app.py")

except requests.exceptions.Timeout:

    print("❌ ResQMap server took too long to respond.")

except Exception as e:

    print("❌ ERROR:")
    print(type(e).__name__)
    print(e)