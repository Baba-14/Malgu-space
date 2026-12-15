# Connect the registration form to a Google Sheet

Each time someone registers on the website, a new row is added to the sheet. The visitor sees a thank-you message and stays on the page. If the sheet can't be reached, they are offered WhatsApp instead.

1. Open the Google Sheet you want to use.
2. Go to **Extensions → Apps Script**.
3. Delete what's in the editor, paste in everything from `apps-script.gs`, and click **Save**.
4. Click **Deploy → New deployment**. Click the gear icon next to "Select type" and choose **Web app**.
   - **Execute as:** Me
   - **Who has access:** Anyone
5. Click **Deploy**. Google will ask you to authorise the script. Choose your account, then **Advanced → Go to project (unsafe) → Allow**. The script was written for this sheet, so this warning is expected.
6. Copy the **Web app URL**. It ends in `/exec`.
7. In `script.js`, paste it between the quotes on this line:
   ```js
   const SHEET_ENDPOINT = '';
   ```

The script creates a **Registrations** tab with headings the first time someone registers.

**If you change the script later:** go to **Deploy → Manage deployments → Edit**, set the version to **New version**, and click **Deploy**. Doing this keeps the same URL.
