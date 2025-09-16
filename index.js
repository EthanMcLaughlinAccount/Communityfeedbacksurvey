import express from "express";
import cors from "cors";
import { google } from "googleapis";

const app = express();
app.use(cors({ origin: "*" })); // allow Base44 calls
app.use(express.json());

const SPREADSHEET_ID = "1w6vkfC2gxPNgEhskFgKC1iDUYhaGbQ0oQheTSBV8LfI";
const RANGE = "Responses!A:E"; // A: Timestamp, B–E: survey answers

// Service account credentials come from environment variable
const credentials = JSON.parse(process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON);

function getSheetsClient() {
  const scopes = ["https://www.googleapis.com/auth/spreadsheets"];
  const auth = new google.auth.JWT(
    credentials.client_email,
    null,
    credentials.private_key,
    scopes
  );
  return google.sheets({ version: "v4", auth });
}

app.post("/submit", async (req, res) => {
  try {
    const {
      community_development_priorities,
      programs_activities,
      challenges_concerns,
      partnerships_resources,
    } = req.body;

    if (
      !community_development_priorities ||
      !programs_activities ||
      !challenges_concerns ||
      !partnerships_resources
    ) {
      return res.status(400).json({ ok: false, error: "Missing fields" });
    }

    const sheets = getSheetsClient();
    const now = new Date().toISOString();

    const values = [[
      now,
      community_development_priorities,
      programs_activities,
      challenges_concerns,
      partnerships_resources,
    ]];

    await sheets.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID,
      range: RANGE,
      valueInputOption: "USER_ENTERED",
      insertDataOption: "INSERT_ROWS",
      requestBody: { values },
    });

    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: "Append failed" });
  }
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => console.log(`✅ Survey API running on port ${PORT}`));
