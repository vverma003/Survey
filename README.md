# Women’s Public Transport BWM Survey

A standalone static Best-Worst Method survey with separate owner and respondent pages. The owner sets the criterion count and fixed criteria, then creates a respondent link. The respondent can complete the survey but cannot edit the criteria.

Open `index.html` directly or serve the folder locally:

```powershell
python -m http.server 8000
```

Then visit `http://localhost:8000`.

Open [index.html](index.html) for the owner page. Create the respondent link, then open or share [respondent.html](respondent.html)'s generated URL.

The criteria are encoded in the respondent URL, so a separate survey configuration service is not required for this static version. Links may become long because all configured criteria are included.

Completed responses are submitted to the configured Google Apps Script endpoint. The JSON is used only as the transport format; it is not displayed on the page or necessarily written to the spreadsheet.

## Google Sheets column layout

In the Apps Script project attached to the spreadsheet, replace the script with [Code.gs](Code.gs). It writes personal details, best/worst selections, and one criterion/score pair per remaining comparison for both best and worst comparisons. The number of comparison columns is based on the criterion count in each response.

After saving and deploying the script:

1. Replace the Apps Script project code with [Code.gs](Code.gs), save it, and redeploy the web app.
2. In the deployment dialog, ensure the web app executes with the intended account and is accessible to the required users.
3. Use the new deployment URL in [survey.js](survey.js). Updating an existing deployment can use the same URL, but verify the deployment is the updated one.
4. Use a new sheet/tab (the script uses `Survey Responses`) or clear the old test rows.
5. Submit a test response and confirm that every value appears in a separate column.

The script removes a `Response JSON` header if present and replaces the header row. Old test rows may remain misaligned and should be cleared before validating the new layout.
