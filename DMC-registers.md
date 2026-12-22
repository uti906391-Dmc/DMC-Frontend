# DMC register deployment and import

Build the frontend with `npm run build -- --configuration production`. Serve the browser output under `dist/DMC` with Angular route fallback. Proxy /api and /uploads to the Node backend before the fallback. Keep /uploads behind access control because Express currently serves those files as static resources. Allow multipart requests slightly larger than the 10 MiB file limit to accommodate the form fields. Local development uses port 3000.

Deploy the backend with its original Old_Outward_Data_Entry_Templatess.xlsx at the backend root. The download endpoint clears the four entry sheets in memory. Use the Excel Upload page for fresh templates. The frontend root copies reflect the masters at the time they were generated. Keep the source workbook outside public web directories.

## Import

1. Select inward or outward and download a blank template. Keep sheet names and headers unchanged. Paste values only. Format reference numbers as text to retain leading zeros. Use DD/MM/YYYY or YYYY-MM-DD.
2. For inward, select office, department and courier. Enter a received date. Use a source office for INTERNAL entries. Source type defaults to EXTERNAL. For outward, match detail sheets to the parent using Import Ref. Keep each reference unique in Outward Entry.
3. Provide historical numbers or explicitly enable generation. Validate and check row counts before importing. The original supplied file contains four dispatches with blank numbers. Check that these are intended business records before saving.
4. Retain the returned number mappings. A second upload with blank numbers creates additional records. After a connection failure verify the register before retrying.

## Deployment checks

- Run `node --test register-import.test.js` in the backend. Run `npm test -- --watch=false --include="**/*inward.spec.ts" --include="**/outward.spec.ts" --include="**/excel-upload.spec.ts"` in the frontend.
- Verify the database has the expected InnoDB sequences, BEFORE INSERT number triggers, unique number indexes, matching masters and the confirmed office mapping. The triggers consume one number per insert, including historical rows. The installed functions use four-digit sequences. Resolve capacity and any existing or imported current-year numbers ahead of the sequence with the database owner before bulk loading. No trigger or schema migration was applied.
- On an isolated staging database, import a small batch in each direction and compare saved numbers and detail rows with the mapping table. Exercise edits, attachments, dispatch and receipt using two offices. Verify rejected duplicates leave no partial records.
- Confirm permitted importer roles and document access before public deployment. The workbook routes require a valid token and currently allow authenticated users to import across offices. The application has no separate import permission check.
