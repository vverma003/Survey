# Women’s Public Transport BWM Survey

A standalone static Best-Worst Method survey with eight editable criteria. It identifies one best and one worst criterion, compares the remaining six criteria with the best criterion, and compares them with the worst criterion.

Open `index.html` directly or serve the folder locally:

```powershell
python -m http.server 8000
```

Then visit `http://localhost:8000`.

Completed responses are submitted to the configured Google Apps Script endpoint. The page also prepares the response as JSON for download.
