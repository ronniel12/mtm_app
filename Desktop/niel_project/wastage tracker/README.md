# Plaza Premium Lounge wastage tracker

A kitchen wastage dashboard inspired by the supplied spreadsheet. Add priced inventory items, record wastage, and view costs by restaurant and reason. Costs convert within weight or volume units and use optional item-specific contents to convert packages into usable amounts. Different count units are not interchangeable without a conversion. Each entry keeps its calculated cost and item name when catalog prices or contents change. Currency is EUR.

## Set up Neon

1. Create a Neon Postgres project and database at [Neon](https://console.neon.tech/).
2. Open its SQL editor and run the contents of `db/schema.sql`. The schema is safe to run again; existing installations must rerun it before deploying this version to add the contents fields. Test the schema update on a database copy first and back up your data.
3. Copy the pooled database connection string from Neon. Keep it private.

## Run locally

Use Node.js 20.9 or newer. Copy `.env.example` to `.env.local` and set:

- `DATABASE_URL`: the Neon connection string.
- `APP_PASSWORD`: a long, unique shared workspace password.
- `SESSION_SECRET`: a separate random secret of at least 32 characters (for example, generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`).

Run `npm install` and `npm run dev`, then open `http://localhost:3000`. Add catalog items before logging wastage. In **Settings**, add, edit or remove wastage reasons; previous entries retain their original reason.

For an item bought in a package, enter the price for one purchase unit and, optionally, the usable contents of that unit. For example, a €12 bottle containing 750 ml costs €0.80 for 50 ml. For canned ingredients measured after draining, enter the drained weight. For a box of 12 pieces, use `pack / box` as the purchase unit and `12 pcs` as contents. Leave contents blank when unnecessary; such items can only be logged in their purchase unit or compatible weight/volume units. Existing catalog items are not guessed or changed: edit them to add their contents. Previously saved wastage costs remain unchanged. New entries cannot treat unrelated count units as equal.

On the overview, choose a restaurant, reason, item or monthly cost breakdown and display it as a bar or doughnut chart. Filter the overview and wastage log by a specific year, month or inclusive date range, as well as the existing recent-period and restaurant filters.

## Import and export

In **Item catalog**, use Import to add up to 1,000 items from a CSV or Excel `.xlsx` file (maximum 5 MB; first worksheet only). Use a header row with `name`, `category`, `price_unit`, and `unit_price`; category may be blank. Optionally add both `contents_quantity` and `contents_unit` columns. Units must be one of `kg`, `g`, `lb`, `oz`, `L`, `ml`, `pcs`, `portions`, `pack / box`, `slices`, `bottle`, or `can`. Prices are non-negative numbers with at most four decimal places; contents quantities must be positive with at most four decimal places. For example:

```csv
name,category,price_unit,unit_price,contents_quantity,contents_unit
Red cabbage,Vegetables,kg,2.50,,
Olive oil,Pantry,bottle,12.00,750,ml
```

Imports add new items only: duplicate names, including names already in the catalog, reject the entire import without changing existing prices. Export a catalog as CSV or Excel to use as a template. CSV text starting with spreadsheet formula characters is prefixed with an apostrophe for safety; review those values before importing them again.

Use Export in **Item catalog** or **Wastage log** to download CSV, Excel (`.xlsx`), PDF, or JSON. Exports contain the currently displayed search results; wastage exports also respect the date and restaurant filters. CSV, Excel, and JSON contain numeric prices and costs in EUR, with dates in `YYYY-MM-DD` format.

## Import the supplied workbook

After running `db/schema.sql`, run `db/import-workbook-v6.sql` in the Neon SQL editor to import the supplied workbook's 11 catalog items and 28 historical wastage entries. The import is transactional and runs only once per database; rerunning it does not duplicate entries. Existing catalog items with matching names keep their current details, while imported entries retain the workbook's recorded costs. Names are trimmed. The workbook's generic catalog notes are not stored.

## Deploy to Vercel

Import this directory as a Vercel project using the Next.js preset. Add the three environment variables above to the project settings for each intended environment, deploy, and open the deployment URL. Run the schema against the intended Neon database before using the app. Do not expose the database URL or secrets to the browser or commit them.

The shared password provides basic workspace access, not individual accounts, roles, audit history, or rate-limiting. Use a strong password and Vercel Deployment Protection or another identity-aware access layer before exposing company data publicly. Rotate the password or session secret to invalidate existing sessions. Back up your Neon database according to your organization's requirements.

## Checks

Run `npm test` and `npm run build`.

The workspace associates SQL files with the PostgreSQL language mode in VS Code. Install a PostgreSQL language extension if that mode is unavailable.
