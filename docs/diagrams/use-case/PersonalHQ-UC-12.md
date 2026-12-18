# UC-12 Manage portfolio CV

**Primary actor** — The signed-in PersonalHQ owner.

**Goal** — Upload, replace, and remove the PDF offered by the portfolio's Download CV button.

## Main success scenario

1. Open CV in the admin sidebar and sign in through Settings if required.
2. Select a PDF of up to 5 MB and upload it to Supabase Storage.
3. View the uploaded CV and replace it with a newer PDF when needed.
4. Visitors download the current CV from the portfolio.
5. The owner can remove the uploaded CV. The original bundled CV is then served.

## Exceptions and acceptance checks

- Only a signed-in owner can upload or remove a CV. The public download is read-only.
- Reject non-PDF files and files over 5 MB without changing the current CV.
- Report storage failures and allow retry. Do not expose server credentials.
- The uploaded CV remains available across server restarts and deployments.
