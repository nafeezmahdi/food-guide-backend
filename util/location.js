const HttpError = require("../models/http-error");

async function getCoordsForAddress(address) {
    const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
        address
    )}`,
        {
            headers: {
                "User-Agent": "FoodGuideMERNApp/1.0",
            },
        }
    );

    if (!response.ok) {
        throw new HttpError("Could not reach geocoding service.", 500);
    }

    const data = await response.json();

    if (!data || data.length === 0) {
        throw new HttpError("Could not find location for the specified address.", 422);
    }

    return {
        lat: parseFloat(data[0].lat),
        lng: parseFloat(data[0].lon),
    };
}

module.exports = getCoordsForAddress;