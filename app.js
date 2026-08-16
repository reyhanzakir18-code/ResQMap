// ============================================================
// RESQMAP AI - COMPLETE APPLICATION
// REPORT-FIRST + SMART LOCATION EXTRACTION
// ============================================================

let running = true;

let recognition = null;

let resqMap = null;

let locationMarker = null;


// ============================================================
// ELEMENT HELPER
// ============================================================

function $(id) {

    return document.getElementById(id);

}


// ============================================================
// CLOCK
// ============================================================

function updateClock() {

    const clock = $("systemClock");

    if (!clock) return;

    clock.textContent =
        new Date().toLocaleTimeString();

}

setInterval(updateClock, 1000);

updateClock();


// ============================================================
// TIMELINE
// ============================================================

function addTimeline(type, text) {

    const timeline = $("timeline");

    if (!timeline) return;

    const empty =
        timeline.querySelector(".timeline-empty");

    if (empty) {
        empty.remove();
    }

    const item =
        document.createElement("div");

    item.className =
        "timeline-item";

    item.innerHTML = `

        <div class="timeline-time">
            ${escapeHTML(new Date().toLocaleTimeString())}
        </div>

        <div class="timeline-type">
            ${escapeHTML(type)}
        </div>

        <div class="timeline-text">
            ${escapeHTML(text)}
        </div>

    `;

    timeline.prepend(item);

}


// ============================================================
// LIVE EVIDENCE
// ============================================================

function addEvidence(type, text) {

    const evidence =
        document.querySelector(".evidence");

    if (!evidence) return;

    const item =
        document.createElement("div");

    item.className =
        "event";

    item.innerHTML = `

        <div class="event-time">
            ${escapeHTML(new Date().toLocaleTimeString())}
        </div>

        <div class="event-type">
            ${escapeHTML(type)}
        </div>

        <div>
            ${escapeHTML(text)}
        </div>

    `;

    evidence.prepend(item);

    while (evidence.children.length > 10) {

        evidence.lastElementChild.remove();

    }

}


// ============================================================
// HTML ESCAPE
// ============================================================

function escapeHTML(value) {

    if (value === null || value === undefined) {
        return "";
    }

    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");

}


// ============================================================
// GET REPORT TEXT
// ============================================================

function getReportText(data) {

    if (!data) return "";

    return String(

        data.report ||
        data.reportText ||
        data.text ||
        data.transcript ||
        data.voice_report ||
        data.voiceReport ||
        ""

    ).trim();

}


// ============================================================
// HAZARD DETECTION
// ============================================================

function detectHazardFromReport(report) {

    const text =
        String(report || "").toLowerCase();

    if (!text) {
        return null;
    }


    if (
        text.includes("flood") ||
        text.includes("flooding") ||
        text.includes("water entered") ||
        text.includes("water level") ||
        text.includes("water everywhere") ||
        text.includes("heavy water")
    ) {

        return "FLOOD";

    }


    if (
        text.includes("fire") ||
        text.includes("burning") ||
        text.includes("flames") ||
        text.includes("smoke")
    ) {

        return "FIRE";

    }


    if (
        text.includes("accident") ||
        text.includes("crash") ||
        text.includes("collision") ||
        text.includes("vehicle accident")
    ) {

        return "ACCIDENT";

    }


    if (
        text.includes("earthquake") ||
        text.includes("earth quake") ||
        text.includes("tremor") ||
        text.includes("shaking")
    ) {

        return "EARTHQUAKE";

    }


    if (
        text.includes("cyclone") ||
        text.includes("storm") ||
        text.includes("strong winds") ||
        text.includes("heavy wind")
    ) {

        return "STORM";

    }


    if (
        text.includes("landslide") ||
        text.includes("land slide")
    ) {

        return "LANDSLIDE";

    }


    if (
        text.includes("building collapsed") ||
        text.includes("building collapse") ||
        text.includes("house collapsed") ||
        text.includes("wall collapsed")
    ) {

        return "BUILDING COLLAPSE";

    }


    if (
        text.includes("electric shock") ||
        text.includes("electrical fire") ||
        text.includes("power line") ||
        text.includes("electricity")
    ) {

        return "ELECTRICAL";

    }


    return null;

}


// ============================================================
// PEOPLE DETECTION
// ============================================================

function detectPeopleFromReport(report) {

    const text =
        String(report || "").toLowerCase();

    if (!text) {
        return null;
    }


    const patterns = [

        /(\d+)\s+(?:people|persons|person|victims|victim|people trapped)/i,

        /(\d+)\s+(?:people are|persons are)/i,

        /(\d+)\s+(?:people trapped|persons trapped)/i

    ];


    for (const pattern of patterns) {

        const match =
            text.match(pattern);

        if (match) {

            return match[1];

        }

    }


    if (
        text.includes("one person") ||
        text.includes("one victim")
    ) {

        return "1";

    }


    if (
        text.includes("two people") ||
        text.includes("two persons") ||
        text.includes("two victims")
    ) {

        return "2";

    }


    if (
        text.includes("three people") ||
        text.includes("three persons") ||
        text.includes("three victims")
    ) {

        return "3";

    }


    if (
        text.includes("many people") ||
        text.includes("several people") ||
        text.includes("crowd")
    ) {

        return "MANY";

    }


    return null;

}


// ============================================================
// URGENCY DETECTION
// ============================================================

function detectUrgencyFromReport(report) {

    const text =
        String(report || "").toLowerCase();

    if (!text) {
        return null;
    }


    if (
        text.includes("urgent") ||
        text.includes("immediately") ||
        text.includes("critical") ||
        text.includes("life threatening") ||
        text.includes("life-threatening") ||
        text.includes("trapped") ||
        text.includes("rescue now") ||
        text.includes("help now")
    ) {

        return "HIGH";

    }


    if (
        text.includes("danger") ||
        text.includes("dangerous") ||
        text.includes("emergency") ||
        text.includes("needs help")
    ) {

        return "MEDIUM";

    }


    return null;

}


// ============================================================
// SMART LOCATION CLEANER
// ============================================================

function cleanDetectedLocation(location) {

    if (!location) return null;

    let value =
        String(location)
            .replace(/\s+/g, " ")
            .trim();


    // Remove leading filler words

    value =
        value.replace(
            /^(?:at|on|near|in|around|from|outside|inside|beside|behind|opposite|nearby)\s+/i,
            ""
        );


    // Remove common incident/report wording
    // from the END of the location.

    const endingPatterns = [

        /\s+(?:and\s+)?(?:there\s+)?(?:are|is|was|were)\s+\d+.*$/i,

        /\s+\d+\s+(?:people|persons|person|victims|victim).*$/i,

        /\s+(?:people|persons|person|victims|victim)\s+(?:are|is|stuck|trapped|injured).*$/i,

        /\s+(?:stuck|trapped|injured|missing|stranded).*$/i,

        /\s+(?:in|with)\s+(?:a\s+)?(?:fire|flood|accident|crash|collision|storm).*$/i,

        /\s+(?:fire|flood|accident|crash|collision|earthquake|storm)\s+(?:accident|incident)?\s*$/i,

        /\s+(?:emergency|help|rescue)\s*$/i

    ];


    for (const pattern of endingPatterns) {

        value =
            value.replace(pattern, "");

    }


    // Remove punctuation at the edges

    value =
        value
            .replace(/^[,.\-:;]+/, "")
            .replace(/[,.\-:;]+$/, "")
            .trim();


    if (value.length < 2) {
        return null;
    }


    return value;

}


// ============================================================
// SMART LOCATION EXTRACTION
// ============================================================

function detectLocationFromReport(report) {

    const original =
        String(report || "")
            .replace(/\s+/g, " ")
            .trim();


    if (!original) {
        return null;
    }


    let text =
        original;


    // ========================================================
    // 1. KNOWN CITY / TOWN NAMES
    // ========================================================

    const knownPlaces = [

        "Cuddalore",
        "Pondicherry",
        "Puducherry",
        "Chidambaram",
        "Panruti",
        "Neyveli",
        "Virudhachalam",
        "Villupuram",
        "Villupuram",
        "Tindivanam",
        "Bhuvanagiri",
        "Parangipettai",
        "Bangalore",
        "Bengaluru",
        "Chennai",
        "Salem",
        "Trichy",
        "Tiruchirappalli",
        "Madurai",
        "Coimbatore"

    ];


    // ========================================================
    // 2. KNOWN LANDMARK TYPES
    // ========================================================

    const landmarkTypes = [

        "bus stand",
        "bus stop",
        "railway station",
        "railway",
        "station",
        "hospital",
        "government hospital",
        "school",
        "college",
        "market",
        "temple",
        "church",
        "mosque",
        "bridge",
        "road",
        "street",
        "main road",
        "high road",
        "junction",
        "signal",
        "petrol bunk",
        "petrol pump",
        "airport",
        "port",
        "beach",
        "park",
        "police station",
        "fire station",
        "collector office",
        "bus depot"

    ];


    // ========================================================
    // 3. LOCATION AFTER "AT / NEAR / IN / ON"
    // ========================================================

    const connectorPatterns = [

        /\b(?:at|near|in|on|around|outside|inside|opposite|beside|behind)\s+(.+)/i,

        /\b(?:location is|location:|incident at|incident is at)\s+(.+)/i

    ];


    for (const pattern of connectorPatterns) {

        const match =
            text.match(pattern);

        if (!match) continue;


        let candidate =
            match[1];


        // Cut at sentence-ending punctuation

        candidate =
            candidate.split(/[.!?]/)[0];


        // Remove report wording

        candidate =
            cleanDetectedLocation(candidate);


        if (!candidate) continue;


        // If candidate contains obvious report wording,
        // try to keep only the location portion.

        const words =
            candidate.split(/\s+/);


        const stopWords = [

            "four",
            "five",
            "six",
            "seven",
            "eight",
            "nine",
            "ten",
            "people",
            "person",
            "persons",
            "victims",
            "victim",
            "stuck",
            "trapped",
            "injured",
            "fire",
            "flood",
            "accident",
            "crash",
            "collision",
            "need",
            "needs",
            "help",
            "rescue",
            "urgent"

        ];


        const cleanedWords = [];


        for (const word of words) {

            const lower =
                word.toLowerCase()
                    .replace(/[,:;]+$/, "");


            if (
                stopWords.includes(lower)
            ) {

                break;

            }


            cleanedWords.push(word);

        }


        if (cleanedWords.length > 0) {

            const cleaned =
                cleanDetectedLocation(
                    cleanedWords.join(" ")
                );


            if (cleaned) {

                return cleaned;

            }

        }

    }


    // ========================================================
    // 4. DIRECT LANDMARK + CITY DETECTION
    //
    // Example:
    // "Cuddalore bus stand four people stuck in fire accident"
    //
    // → Cuddalore bus stand
    // ========================================================

    for (const place of knownPlaces) {

        for (const landmark of landmarkTypes) {

            const pattern =
                new RegExp(
                    "\\b" +
                    place +
                    "\\s+" +
                    landmark.replace(/\s+/g, "\\s+") +
                    "\\b",
                    "i"
                );


            const match =
                text.match(pattern);


            if (match) {

                return match[0]
                    .trim();

            }

        }

    }


    // ========================================================
    // 5. CITY NAME ALONE
    //
    // Example:
    // "Pondicherry four people stuck in fire accident"
    //
    // → Pondicherry
    // ========================================================

    for (const place of knownPlaces) {

        const pattern =
            new RegExp(
                "\\b" +
                place +
                "\\b",
                "i"
            );


        if (pattern.test(text)) {

            return place;

        }

    }


    // ========================================================
    // 6. ROAD / STREET + CITY
    // ========================================================

    const roadPattern =
        text.match(
            /\b([A-Za-z0-9][A-Za-z0-9\s-]{1,60}\s+(?:Road|Rd|Street|St|Main Road|High Road))\b/i
        );


    if (roadPattern) {

        return cleanDetectedLocation(
            roadPattern[1]
        );

    }


    // ========================================================
    // 7. FALLBACK
    //
    // Try the first meaningful phrase before obvious
    // emergency information.
    // ========================================================

    let fallback =
        text;


    fallback =
        fallback.split(/[.!?]/)[0];


    const emergencyIndex =
        fallback.search(
            /\b(?:fire|flood|accident|crash|collision|earthquake|storm|trapped|stuck|injured|rescue|help)\b/i
        );


    if (emergencyIndex > 0) {

        fallback =
            fallback
                .substring(0, emergencyIndex)
                .trim();

    }


    fallback =
        cleanDetectedLocation(
            fallback
        );


    if (
        fallback &&
        fallback.length >= 3 &&
        fallback.length <= 80
    ) {

        return fallback;

    }


    return null;

}


// ============================================================
// INCIDENT NAME
// ============================================================

function createIncidentName(
    report,
    hazard,
    location
) {

    if (location && hazard) {

        return `${location} ${capitalizeWords(hazard.toLowerCase())}`;

    }

    if (location) {

        return location;

    }

    if (hazard) {

        return `${capitalizeWords(hazard.toLowerCase())} Incident`;

    }

    return "Reported Incident";

}


// ============================================================
// CAPITALIZE WORDS
// ============================================================

function capitalizeWords(text) {

    return String(text || "")
        .replace(/\b\w/g, char =>
            char.toUpperCase()
        );

}


// ============================================================
// UPDATE DASHBOARD
// ============================================================

function showAnalysis(data) {

    if (!data) return;

    const a =
        data.analysis || {};

    const report =
        getReportText(data);


    const reportHazard =
        detectHazardFromReport(report);

    const reportPeople =
        detectPeopleFromReport(report);

    const reportUrgency =
        detectUrgencyFromReport(report);

    const reportLocation =
        detectLocationFromReport(report);


    const hazard =
        reportHazard ||
        a.hazard ||
        "UNKNOWN";


    const people =
        reportPeople !== null
            ? reportPeople
            : (
                a.people !== undefined &&
                a.people !== null
                    ? a.people
                    : "UNKNOWN"
            );


    const urgency =
        reportUrgency ||
        a.urgency ||
        "UNKNOWN";


    const location =
        reportLocation ||
        a.location ||
        "UNKNOWN";


    const status =
        a.status ||
        "UNKNOWN";


    // ========================================================
    // INCIDENT NAME
    // ========================================================

    let incidentName =
        data.incident &&
        data.incident.name
            ? data.incident.name
            : null;


    if (
        reportLocation ||
        reportHazard
    ) {

        incidentName =
            createIncidentName(
                report,
                reportHazard || a.hazard,
                reportLocation || a.location
            );

    }


    if ($("incidentName")) {

        $("incidentName").textContent =
            incidentName ||
            "Reported Incident";

    }


    // ========================================================
    // HAZARD
    // ========================================================

    if ($("incidentHazard")) {

        $("incidentHazard").textContent =
            String(hazard).toUpperCase();

    }


    // ========================================================
    // STATUS
    // ========================================================

    if ($("incidentStatus")) {

        $("incidentStatus").textContent =
            String(status).toUpperCase();

    }


    // ========================================================
    // PEOPLE
    // ========================================================

    if ($("incidentPeople")) {

        $("incidentPeople").textContent =
            people;

    }


    // ========================================================
    // URGENCY
    // ========================================================

    if ($("incidentUrgency")) {

        $("incidentUrgency").textContent =
            String(urgency).toUpperCase();

    }


    // ========================================================
    // CONFIDENCE
    // ========================================================

    if ($("confidenceValue")) {

        $("confidenceValue").textContent =
            (a.confidence ?? 0) + "%";

    }


    if ($("confidenceLabel")) {

        $("confidenceLabel").textContent =
            report
                ? "REPORT + AI EVIDENCE"
                : ((a.evidence || "UNKNOWN") + " EVIDENCE");

    }


    if ($("sideConfidence")) {

        $("sideConfidence").textContent =
            (a.confidence ?? 0) + "%";

    }


    // ========================================================
    // LOCATION DISPLAY
    // ========================================================

    if ($("locationValue")) {

        $("locationValue").textContent =
            location;

    }


    // ========================================================
    // INFORMATION GAP
    // ========================================================

    if ($("gapValue")) {

        $("gapValue").textContent =
            a.information_gap ||
            "No major information gap";

    }


    // ========================================================
    // RECOMMENDATION
    // ========================================================

    if ($("recommendationValue")) {

        $("recommendationValue").textContent =
            a.recommendation ||
            "VERIFY INFORMATION";

    }


    // ========================================================
    // VULNERABLE PERSON
    // ========================================================

    if ($("vulnerableValue")) {

        $("vulnerableValue").textContent =
            a.vulnerable_person ||
            "None detected";

    }


    if ($("vulnerableDetails")) {

        $("vulnerableDetails").textContent =
            a.vulnerable_person ||
            "None detected";

    }


    // ========================================================
    // LIVE RECOMMENDATION
    // ========================================================

    if ($("liveRecommendation")) {

        $("liveRecommendation").textContent =
            a.recommendation ||
            "VERIFY INFORMATION";

    }


    // ========================================================
    // AI STATE
    // ========================================================

    if ($("aiState")) {

        $("aiState").textContent =
            "ANALYSIS COMPLETE";

    }


    // ========================================================
    // SUMMARY
    // ========================================================

    if ($("summaryIncident")) {

        $("summaryIncident").textContent =
            incidentName ||
            "Reported Incident";

    }


    if ($("summaryHazard")) {

        $("summaryHazard").textContent =
            String(hazard).toUpperCase();

    }


    if ($("summaryStatus")) {

        $("summaryStatus").textContent =
            String(status).toUpperCase();

    }


    if ($("summaryPeople")) {

        $("summaryPeople").textContent =
            people;

    }


    if ($("summaryUrgency")) {

        $("summaryUrgency").textContent =
            String(urgency).toUpperCase();

    }


    // ========================================================
    // ORIGINAL REPORT
    // ========================================================

    showOriginalReport(report);


    // ========================================================
    // TRACE REPORTED LOCATION
    // ========================================================

    if (
        location &&
        location !== "unknown" &&
        location !== "UNKNOWN"
    ) {

        traceLocation(location);

    }

}


// ============================================================
// SHOW ORIGINAL REPORT
// ============================================================

function showOriginalReport(report) {

    if (!report) return;


    const possibleElements = [

        $("originalReport"),

        $("reportText"),

        $("voiceReport"),

        $("liveReport"),

        $("reportedText")

    ];


    const element =
        possibleElements.find(
            item => item
        );


    if (element) {

        element.textContent =
            report;

        return;

    }


    const voiceSection =
        document.querySelector(".evidence");


    if (!voiceSection) return;


    const reportBox =
        document.createElement("div");


    reportBox.className =
        "event original-report";


    reportBox.innerHTML = `

        <div class="event-type">
            📄 ORIGINAL REPORT
        </div>

        <div>
            ${escapeHTML(report)}
        </div>

    `;


    voiceSection.prepend(
        reportBox
    );

}


// ============================================================
// CONFLICT DETECTION
// ============================================================

function showConflict(conflict) {

    const box =
        $("conflictBox");

    if (!box || !conflict) return;


    if (!conflict.conflict) {

        box.innerHTML = `

            <b>
                ✓ NO CONFLICT
            </b>

            <p>
                Current reports are consistent.
            </p>

        `;

        return;

    }


    box.innerHTML = `

        <b>
            ⚠️ CONTRADICTORY EVIDENCE DETECTED
        </b>

        <p>
            ${escapeHTML(conflict.message)}
        </p>

        <hr>

        <b>
            Decision-critical gap:
        </b>

        <p>
            ${escapeHTML(conflict.critical_gap)}
        </p>

        <b>
            🎯 AI RECOMMENDATION
        </b>

        <h2>
            ${escapeHTML(conflict.recommendation)}
        </h2>

    `;

}


// ============================================================
// INITIALIZE MAP
// ============================================================

function initializeMap() {

    const mapElement =
        $("resqMap");

    if (!mapElement) {

        console.error(
            "❌ Map element not found."
        );

        return;

    }


    if (typeof L === "undefined") {

        console.error(
            "❌ Leaflet is not loaded."
        );

        return;

    }


    if (resqMap) return;


    resqMap =
        L.map("resqMap").setView(
            [11.7480, 79.7714],
            11
        );


    L.tileLayer(
        "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        {

            maxZoom: 19,

            attribution:
                "&copy; OpenStreetMap contributors"

        }

    ).addTo(resqMap);


    console.log(
        "🗺️ ResQMap map ready."
    );

}


// ============================================================
// SMART LOCATION TRACING
// ============================================================

async function traceLocation(locationText) {

    if (!locationText) return;


    const location =
        String(locationText)
            .trim();


    if (!location) return;


    const result =
        $("locationResult");


    if (result) {

        result.innerHTML = `

            🔎 Tracing reported location:

            <strong>
                ${escapeHTML(location)}
            </strong>

        `;

    }


    try {

        // ====================================================
        // IMPORTANT:
        // DO NOT FORCE "CUDDALORE" ON EVERY SEARCH.
        //
        // Pondicherry must search Pondicherry.
        // Cuddalore must search Cuddalore.
        // ====================================================

        const searches = [

            `${location}, Tamil Nadu, India`,

            `${location}, India`,

            location

        ];


        let place = null;


        // ====================================================
        // TRY MULTIPLE SEARCHES
        // ====================================================

        for (const searchText of searches) {

            const query =
                encodeURIComponent(
                    searchText
                );


            const url =
                "https://nominatim.openstreetmap.org/search" +
                "?format=json" +
                "&limit=5" +
                "&countrycodes=in" +
                "&q=" +
                query;


            const response =
                await fetch(
                    url,
                    {
                        headers: {
                            "Accept":
                                "application/json"
                        }
                    }
                );


            if (!response.ok) {

                continue;

            }


            const places =
                await response.json();


            if (
                places &&
                places.length > 0
            ) {

                // Prefer a result that is geographically
                // relevant to Tamil Nadu.

                const tamilNaduPlace =
                    places.find(
                        item =>
                            String(
                                item.display_name || ""
                            )
                                .toLowerCase()
                                .includes("tamil nadu")
                    );


                place =
                    tamilNaduPlace ||
                    places[0];


                if (place) {
                    break;
                }

            }

        }


        // ====================================================
        // NO RESULT
        // ====================================================

        if (!place) {

            if (result) {

                result.innerHTML = `

                    ⚠️ Location could not be
                    automatically mapped.

                    <br><br>

                    <strong>
                        Reported location:
                    </strong>

                    ${escapeHTML(location)}

                `;

            }

            addEvidence(
                "⚠️ LOCATION",
                "Could not map reported location: " +
                location
            );

            return;

        }


        // ====================================================
        // COORDINATES
        // ====================================================

        const latitude =
            Number(place.lat);


        const longitude =
            Number(place.lon);


        const displayName =
            place.display_name ||
            location;


        if (
            !Number.isFinite(latitude) ||
            !Number.isFinite(longitude)
        ) {

            throw new Error(
                "Invalid coordinates returned by map service."
            );

        }


        // ====================================================
        // DISPLAY LOCATION
        // ====================================================

        if (result) {

            result.innerHTML = `

                <strong>
                    📍 REPORTED LOCATION
                </strong>

                <br><br>

                <strong>
                    ${escapeHTML(location)}
                </strong>

                <br><br>

                <small>
                    Map match:
                    ${escapeHTML(displayName)}
                </small>

                <br><br>

                <span class="location-coordinates">

                    Latitude:
                    ${latitude.toFixed(6)}

                    <br>

                    Longitude:
                    ${longitude.toFixed(6)}

                </span>

            `;

        }


        // ====================================================
        // INITIALIZE MAP
        // ====================================================

        initializeMap();


        if (!resqMap) return;


        // ====================================================
        // REMOVE OLD MARKER
        // ====================================================

        if (locationMarker) {

            resqMap.removeLayer(
                locationMarker
            );

            locationMarker = null;

        }


        // ====================================================
        // MOVE MAP TO REPORTED LOCATION
        // ====================================================

        resqMap.setView(
            [
                latitude,
                longitude
            ],
            16,
            {
                animate: true
            }
        );


        // ====================================================
        // CREATE INCIDENT MARKER
        // ====================================================

        locationMarker =
            L.marker(
                [
                    latitude,
                    longitude
                ]
            ).addTo(resqMap);


        // ====================================================
        // POPUP
        // ====================================================

        locationMarker
            .bindPopup(`

                <b>
                    🚨 RESQMAP INCIDENT
                </b>

                <br><br>

                <b>
                    Reported location:
                </b>

                <br>

                ${escapeHTML(location)}

                <br><br>

                <small>

                    <b>
                        Map match:
                    </b>

                    <br>

                    ${escapeHTML(displayName)}

                    <br><br>

                    Latitude:
                    ${latitude.toFixed(6)}

                    <br>

                    Longitude:
                    ${longitude.toFixed(6)}

                </small>

            `)
            .openPopup();


        // ====================================================
        // LOG
        // ====================================================

        addTimeline(
            "📍 LOCATION TRACED",
            "Reported: " + location
        );


        addEvidence(
            "📍 LOCATION",
            "Mapped reported location: " +
            location
        );


        console.log(
            "📍 Reported location:",
            location
        );


        console.log(
            "🗺️ Map match:",
            displayName
        );


        console.log(
            "Latitude:",
            latitude
        );


        console.log(
            "Longitude:",
            longitude
        );

    }


    catch (error) {

        console.error(
            "❌ Location tracing error:",
            error
        );


        if (result) {

            result.innerHTML = `

                ⚠️ Unable to automatically map
                the reported location.

                <br><br>

                <strong>
                    Reported:
                </strong>

                ${escapeHTML(location)}

            `;

        }

    }

}


// ============================================================
// SEND VOICE REPORT
// ============================================================

async function sendVoiceReport(text) {

    if (
        !text ||
        !text.trim()
    ) {

        return;

    }


    const cleanText =
        text.trim();


    addEvidence(
        "🎙️ ORIGINAL VOICE REPORT",
        cleanText
    );


    addTimeline(
        "🎙️ ORIGINAL VOICE REPORT",
        cleanText
    );


    if ($("micStatus")) {

        $("micStatus").textContent =
            "📡 Sending report to ResQMap AI...";

    }


    if ($("aiState")) {

        $("aiState").textContent =
            "ANALYZING...";

    }


    try {

        const response =
            await fetch(
                "/api/live-report",
                {

                    method: "POST",

                    headers: {

                        "Content-Type":
                            "application/json"

                    },

                    body: JSON.stringify({

                        text:
                            cleanText

                    })

                }
            );


        const data =
            await response.json();


        if (!response.ok) {

            throw new Error(

                data.error ||
                "Server returned " +
                response.status

            );

        }


        console.log(
            "🤖 AI response:",
            data
        );


        // ====================================================
        // FORCE ORIGINAL REPORT
        // ====================================================

        data.report =
            cleanText;

        data.reportText =
            cleanText;

        data.text =
            cleanText;


        // ====================================================
        // DASHBOARD
        // ====================================================

        showAnalysis(data);


        // ====================================================
        // AI ANALYSIS
        // ====================================================

        if (data.analysis) {

            addEvidence(

                "🤖 AI ANALYSIS",

                `Hazard: ${
                    data.analysis.hazard ||
                    "Unknown"
                } | People: ${
                    data.analysis.people ??
                    "Unknown"
                } | Status: ${
                    data.analysis.status ||
                    "Unknown"
                } | Urgency: ${
                    data.analysis.urgency ||
                    "Unknown"
                }`

            );


            addTimeline(

                "🤖 AI ANALYSIS",

                `Confidence: ${
                    data.analysis.confidence ??
                    0
                }% | Recommendation: ${
                    data.analysis.recommendation ||
                    "VERIFY"
                }`

            );

        }


        // ====================================================
        // REPORT INTERPRETATION
        // ====================================================

        const detectedHazard =
            detectHazardFromReport(
                cleanText
            );


        const detectedPeople =
            detectPeopleFromReport(
                cleanText
            );


        const detectedUrgency =
            detectUrgencyFromReport(
                cleanText
            );


        const detectedLocation =
            detectLocationFromReport(
                cleanText
            );


        addEvidence(

            "📄 REPORT INTERPRETATION",

            `Hazard: ${
                detectedHazard ||
                "Not explicitly stated"
            } | Location: ${
                detectedLocation ||
                "Not explicitly detected"
            } | People: ${
                detectedPeople ??
                "Not explicitly stated"
            } | Urgency: ${
                detectedUrgency ||
                "Not explicitly stated"
            }`

        );


        // ====================================================
        // CONFLICT
        // ====================================================

        showConflict(
            data.conflict
        );


        if (
            data.conflict &&
            data.conflict.conflict
        ) {

            addEvidence(
                "⚠️ CONFLICT",
                data.conflict.message
            );


            addTimeline(
                "⚠️ CONFLICT DETECTED",
                data.conflict.message
            );


            addEvidence(
                "🎯 RECOMMENDATION",
                data.conflict.recommendation
            );

        }


        // ====================================================
        // VULNERABLE PERSON
        // ====================================================

        if (
            data.analysis &&
            data.analysis.vulnerable_person
        ) {

            addEvidence(
                "⚠️ VULNERABLE PERSON",
                data.analysis.vulnerable_person
            );

        }


        // ====================================================
        // SUCCESS
        // ====================================================

        if ($("micStatus")) {

            $("micStatus").textContent =
                "✅ Report analyzed successfully.";

        }


        if ($("aiState")) {

            $("aiState").textContent =
                "ONLINE";

        }

    }


    catch (error) {

        console.error(
            "❌ ResQMap error:",
            error
        );


        if ($("micStatus")) {

            $("micStatus").textContent =
                "❌ Could not send report.";

        }


        if ($("aiState")) {

            $("aiState").textContent =
                "CONNECTION ERROR";

        }


        addEvidence(
            "❌ ERROR",
            error.message
        );

    }

}


// ============================================================
// SPEECH RECOGNITION
// ============================================================

function setupVoiceRecognition() {

    const micButton =
        $("micButton");


    const micStatus =
        $("micStatus");


    if (
        !micButton ||
        !micStatus
    ) {

        console.log(
            "Microphone controls not found."
        );

        return;

    }


    const SpeechRecognition =
        window.SpeechRecognition ||
        window.webkitSpeechRecognition;


    if (!SpeechRecognition) {

        micButton.disabled =
            true;


        micStatus.textContent =
            "❌ Speech recognition is not supported by this browser.";

        return;

    }


    recognition =
        new SpeechRecognition();


    recognition.lang =
        "en-IN";


    recognition.continuous =
        false;


    recognition.interimResults =
        false;


    recognition.onstart =
        function () {

            micButton.textContent =
                "🔴 LISTENING...";


            micStatus.textContent =
                "🎙️ Speak your emergency report...";


            if ($("aiState")) {

                $("aiState").textContent =
                    "LISTENING...";

            }

        };


    recognition.onresult =
        async function (event) {

            const text =
                event.results[0][0]
                    .transcript;


            console.log(
                "🎙️ Voice report:",
                text
            );


            micStatus.textContent =
                "🧠 Processing...";


            await sendVoiceReport(
                text
            );

        };


    recognition.onerror =
        function (event) {

            console.error(
                "Speech recognition error:",
                event.error
            );


            micButton.textContent =
                "🎙️ START VOICE REPORT";


            if (
                event.error ===
                "not-allowed"
            ) {

                micStatus.textContent =
                    "❌ Microphone permission denied.";

            }

            else if (
                event.error ===
                "no-speech"
            ) {

                micStatus.textContent =
                    "⚠️ No speech detected.";

            }

            else {

                micStatus.textContent =
                    "❌ Microphone error: " +
                    event.error;

            }


            if ($("aiState")) {

                $("aiState").textContent =
                    "ONLINE";

            }

        };


    recognition.onend =
        function () {

            micButton.textContent =
                "🎙️ START VOICE REPORT";

        };


    micButton.onclick =
        function () {

            try {

                recognition.start();

            }

            catch (error) {

                console.log(
                    "Recognition already running."
                );

            }

        };

}


// ============================================================
// HUMAN DECISION
// ============================================================

async function makeDecision(decision) {

    try {

        const response =
            await fetch(
                "/api/decision/" +
                decision,
                {
                    method: "POST"
                }
            );


        const result =
            await response.json();


        if (!response.ok) {

            throw new Error(
                result.error ||
                "Decision failed"
            );

        }


        if (result.success) {

            if ($("decisionStatus")) {

                $("decisionStatus").innerHTML = `

                    <span>
                        ●
                    </span>

                    HUMAN DECISION:
                    ${escapeHTML(result.decision)}

                `;

            }


            addTimeline(
                "👨‍🚒 HUMAN DECISION",
                `${result.decision} recorded at ${result.time}`
            );


            addEvidence(
                "✅ DECISION RECORDED",
                `${result.decision} recorded.`
            );

        }

    }


    catch (error) {

        console.error(
            error
        );


        addEvidence(
            "❌ ERROR",
            "Decision could not be recorded."
        );

    }

}


// ============================================================
// SUMMARY SYNC
// ============================================================

function syncSummary() {

    const name =
        $("incidentName");

    const hazard =
        $("incidentHazard");

    const status =
        $("incidentStatus");

    const people =
        $("incidentPeople");

    const urgency =
        $("incidentUrgency");


    if (
        name &&
        $("summaryIncident")
    ) {

        $("summaryIncident").textContent =
            name.textContent;

    }


    if (
        hazard &&
        $("summaryHazard")
    ) {

        $("summaryHazard").textContent =
            hazard.textContent;

    }


    if (
        status &&
        $("summaryStatus")
    ) {

        $("summaryStatus").textContent =
            status.textContent;

    }


    if (
        people &&
        $("summaryPeople")
    ) {

        $("summaryPeople").textContent =
            people.textContent;

    }


    if (
        urgency &&
        $("summaryUrgency")
    ) {

        $("summaryUrgency").textContent =
            urgency.textContent;

    }

}


// ============================================================
// INITIALIZATION
// ============================================================

document.addEventListener(
    "DOMContentLoaded",
    function () {

        const approve =
            $("approve");


        const verify =
            $("verify");


        const override =
            $("override");


        if (approve) {

            approve.onclick =
                function () {

                    makeDecision(
                        "APPROVE"
                    );

                };

        }


        if (verify) {

            verify.onclick =
                function () {

                    makeDecision(
                        "VERIFY"
                    );

                };

        }


        if (override) {

            override.onclick =
                function () {

                    makeDecision(
                        "OVERRIDE"
                    );

                };

        }


        // ====================================================
        // MAP
        // ====================================================

        initializeMap();


        // ====================================================
        // MICROPHONE
        // ====================================================

        setupVoiceRecognition();


        // ====================================================
        // SUMMARY
        // ====================================================

        setInterval(
            syncSummary,
            500
        );


        console.log(
            "🤖 ResQMap AI dashboard ready."
        );

    }

);