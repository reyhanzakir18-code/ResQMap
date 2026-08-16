from flask import Flask, render_template, request, jsonify
from datetime import datetime
import re

app = Flask(__name__)


# ============================================================
# INCIDENT DATABASE
# ============================================================

incident = {
    "id": "021",
    "name": "Gandhi Street Flood",
    "reports": [],
    "decisions": []
}


# ============================================================
# AI REPORT ANALYZER
# ============================================================

def analyze_report(text):

    text_lower = text.lower()

    # --------------------------------------------------------
    # HAZARD DETECTION
    # --------------------------------------------------------

    hazards = {
        "flood": [
            "flood",
            "flooded",
            "water rising",
            "water entering",
            "heavy water"
        ],
        "fire": [
            "fire",
            "burning",
            "smoke",
            "flames"
        ],
        "accident": [
            "accident",
            "crash",
            "collision",
            "vehicle crash"
        ],
        "earthquake": [
            "earthquake",
            "tremor",
            "building shaking"
        ],
        "landslide": [
            "landslide",
            "mudslide",
            "rocks falling"
        ]
    }

    hazard = "unknown"

    for name, words in hazards.items():

        if any(word in text_lower for word in words):

            hazard = name
            break


    # --------------------------------------------------------
    # STATUS DETECTION
    # --------------------------------------------------------

    if any(x in text_lower for x in [
        "rescued",
        "safe now",
        "everyone is safe",
        "evacuated"
    ]):

        status = "reported rescued"

    elif any(x in text_lower for x in [
        "trapped",
        "stuck",
        "still inside",
        "need help",
        "needs help"
    ]):

        status = "people still need help"

    else:

        status = "unknown"


    # --------------------------------------------------------
    # PEOPLE COUNT
    # --------------------------------------------------------

    people = None

    number_words = {
        "one": 1,
        "two": 2,
        "three": 3,
        "four": 4,
        "five": 5,
        "six": 6,
        "seven": 7,
        "eight": 8,
        "nine": 9,
        "ten": 10
    }

    number_match = re.search(
        r"\b(\d+)\s+(?:people|persons|victims|members|individuals)\b",
        text_lower
    )

    if number_match:

        people = int(number_match.group(1))

    else:

        for word, number in number_words.items():

            if re.search(
                rf"\b{word}\s+(?:people|persons|victims|members)\b",
                text_lower
            ):

                people = number
                break


    # --------------------------------------------------------
    # VULNERABLE PERSON
    # --------------------------------------------------------

    vulnerable = None

    if any(x in text_lower for x in [
        "grandmother",
        "grandfather",
        "elderly",
        "old person",
        "senior citizen"
    ]):

        vulnerable = "elderly person"

    elif any(x in text_lower for x in [
        "baby",
        "infant",
        "child",
        "children"
    ]):

        vulnerable = "child"

    elif any(x in text_lower for x in [
        "disabled",
        "wheelchair",
        "cannot walk"
    ]):

        vulnerable = "person with mobility difficulty"


    # --------------------------------------------------------
    # LOCATION
    # --------------------------------------------------------

    location = "unknown"

    location_patterns = [
        r"(?:at|near|on|in)\s+([A-Z][A-Za-z]*(?:\s+[A-Z][A-Za-z]*){0,4})",
        r"(?:street|road|avenue|area)\s+([A-Za-z0-9 ]+)"
    ]

    for pattern in location_patterns:

        match = re.search(
            pattern,
            text
        )

        if match:

            location = match.group(1).strip(
                " .,!?;"
            )

            break


    # --------------------------------------------------------
    # URGENCY
    # --------------------------------------------------------

    urgency = "medium"

    critical_words = [
        "trapped",
        "cannot escape",
        "water rising",
        "fire spreading",
        "unconscious",
        "critical",
        "life threatening",
        "life-threatening",
        "child trapped",
        "elderly person"
    ]

    high_words = [
        "need help",
        "injured",
        "smoke",
        "stuck",
        "danger",
        "emergency"
    ]

    if any(word in text_lower for word in critical_words):

        urgency = "critical"

    elif any(word in text_lower for word in high_words):

        urgency = "high"


    # --------------------------------------------------------
    # CONFIDENCE
    # --------------------------------------------------------

    confidence = 50

    if hazard != "unknown":
        confidence += 15

    if people is not None:
        confidence += 10

    if location != "unknown":
        confidence += 10

    if status != "unknown":
        confidence += 10

    confidence = min(confidence, 100)


    # --------------------------------------------------------
    # INFORMATION GAP
    # --------------------------------------------------------

    gaps = []

    if location == "unknown":
        gaps.append("Exact location unknown")

    if people is None:
        gaps.append("Number of people unknown")

    if status == "unknown":
        gaps.append("Current rescue status unknown")

    information_gap = "; ".join(gaps)

    if not information_gap:
        information_gap = "No major information gap detected"


    # --------------------------------------------------------
    # RECOMMENDATION
    # --------------------------------------------------------

    if urgency == "critical":

        recommendation = "IMMEDIATE RESPONSE"

    elif status == "reported rescued":

        recommendation = "VERIFY RESCUE STATUS"

    elif status == "people still need help":

        recommendation = "DISPATCH RESCUE TEAM"

    else:

        recommendation = "VERIFY INFORMATION"


    # --------------------------------------------------------
    # FINAL ANALYSIS
    # --------------------------------------------------------

    return {

        "report":
            text,

        "hazard":
            hazard,

        "status":
            status,

        "people":
            people,

        "vulnerable_person":
            vulnerable,

        "location":
            location,

        "urgency":
            urgency,

        "confidence":
            confidence,

        "evidence":
            (
                "HIGH"
                if confidence >= 80
                else
                "MODERATE"
                if confidence >= 60
                else
                "LOW"
            ),

        "information_gap":
            information_gap,

        "recommendation":
            recommendation,

        "analyzed_at":
            datetime.now().strftime("%H:%M:%S")
    }


# ============================================================
# CONFLICT DETECTION
# ============================================================

def detect_conflict():

    reports = incident["reports"]

    rescued = False
    needs_help = False

    for report in reports:

        analysis = report["analysis"]

        if analysis["status"] == "reported rescued":

            rescued = True

        if analysis["status"] == "people still need help":

            needs_help = True


    if rescued and needs_help:

        return {

            "conflict": True,

            "critical_gap":
                "Current rescue status",

            "message":
                "Different reports disagree about the current rescue status.",

            "recommendation":
                "RAPID VERIFY"
        }


    return {

        "conflict": False,

        "critical_gap":
            None,

        "message":
            "No contradictory rescue status detected.",

        "recommendation":
            None
    }


# ============================================================
# HOME
# ============================================================

@app.route("/")
def home():

    return render_template(
        "index.html"
    )


# ============================================================
# LIVE REPORT
# ============================================================

@app.route(
    "/api/live-report",
    methods=["GET", "POST"]
)
def live_report():

    # --------------------------------------------------------
    # MICROPHONE / EXTERNAL REPORT
    # --------------------------------------------------------

    if request.method == "POST":

        data = request.get_json(
            silent=True
        ) or {}

        text = data.get(
            "text",
            ""
        ).strip()

        if not text:

            return jsonify({

                "success": False,

                "error":
                    "No report received"

            }), 400

        incoming = {

            "type":
                "🎙️ INCOMING VOICE REPORT",

            "text":
                text
        }


    # --------------------------------------------------------
    # DEMO REPORT
    # --------------------------------------------------------

    else:

        demo_reports = [

            {
                "type":
                    "📞 INCOMING CALL",

                "text":
                    "Hello, we are at Gandhi Street. "
                    "The water is entering the house. "
                    "There are 3 people still trapped upstairs "
                    "and my grandmother cannot come downstairs."
            },

            {
                "type":
                    "💬 INCOMING MESSAGE",

                "text":
                    "Family from the flooded house has been rescued. "
                    "Everyone is safe now."
            },

            {
                "type":
                    "📻 FIELD RADIO",

                "text":
                    "Gandhi Street team reports that two people "
                    "are still trapped on the second floor."
            },

            {
                "type":
                    "📞 INCOMING CALL",

                "text":
                    "An elderly person still needs help "
                    "near Gandhi Street. Water is rising."
            }
        ]

        index = (
            len(incident["reports"])
            % len(demo_reports)
        )

        incoming = demo_reports[index]


    # --------------------------------------------------------
    # AI ANALYSIS
    # --------------------------------------------------------

    analysis = analyze_report(
        incoming["text"]
    )


    # --------------------------------------------------------
    # SAVE EVIDENCE
    # --------------------------------------------------------

    incident["reports"].append({

        "type":
            incoming["type"],

        "received_at":
            datetime.now().strftime(
                "%H:%M:%S"
            ),

        "analysis":
            analysis
    })


    # --------------------------------------------------------
    # CONFLICT
    # --------------------------------------------------------

    conflict = detect_conflict()


    # --------------------------------------------------------
    # RESPONSE
    # --------------------------------------------------------

    return jsonify({

        "success":
            True,

        "incident": {

            "id":
                incident["id"],

            "name":
                incident["name"]
        },

        "incoming":
            incoming,

        "analysis":
            analysis,

        "conflict":
            conflict
    })


# ============================================================
# HUMAN DECISION
# ============================================================

@app.route(
    "/api/decision/<decision>",
    methods=["POST"]
)
def decision(decision):

    decision = decision.upper()

    allowed = [
        "APPROVE",
        "VERIFY",
        "OVERRIDE"
    ]

    if decision not in allowed:

        return jsonify({

            "success":
                False,

            "error":
                "Invalid decision"

        }), 400


    now = datetime.now().strftime(
        "%H:%M:%S"
    )


    incident["decisions"].append({

        "decision":
            decision,

        "time":
            now
    })


    return jsonify({

        "success":
            True,

        "decision":
            decision,

        "time":
            now
    })


# ============================================================
# OPTIONAL ANALYZE ENDPOINT
# ============================================================

@app.route(
    "/api/analyze",
    methods=["POST"]
)
def analyze_api():

    data = request.get_json(
        silent=True
    ) or {}

    text = data.get(
        "text",
        ""
    ).strip()

    if not text:

        return jsonify({

            "success":
                False,

            "error":
                "No report received"

        }), 400


    result = analyze_report(
        text
    )


    return jsonify({

        "success":
            True,

        "analysis":
            result
    })


# ============================================================
# RUN
# ============================================================

if __name__ == "__main__":

    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True
    )
