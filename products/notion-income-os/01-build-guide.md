# Build guide (45 minutes)

## 1. Import (10 min)
1. Create a page called **Income OS**.
2. For each CSV in `csv/`: type `/import` → CSV → choose the file. Notion creates a database per file. Rename each to the bold name in `00-README.md`.
3. Move all eight databases inside **Income OS**.

## 2. Fix property types (10 min)
Notion imports most columns as text. Change types per `02-property-spec.md`. The ones that matter: dates as Date, prices and fees as Number, Stage/Status/Class as Select, "Approved by me" as Checkbox, URLs as URL.

## 3. Relations (10 min)
- Experiments.Stream → Streams (relation, show on both)
- Offers.Stream → Streams
- Weekly Reviews.Streams reviewed → Streams
- Decisions.Stream → Streams
- Leads.Fits SKU → Offers

Delete the old text columns once the relation is filled.

## 4. Formulas (10 min)
Paste from `02-property-spec.md`: `Days to kill review`, `Kill review due`, `Re-verify overdue`, `Net per sale`.

## 5. Dashboard (5 min)
On the **Income OS** page add linked views:
1. Streams — Board by Stage
2. Streams — Table filtered `Kill review due` is checked
3. Experiments — Table filtered Status = Running
4. Payers — Table filtered `Re-verify overdue` is checked
5. Leads — Table filtered `Approved by me` unchecked
6. Fee Calculator — Table sorted by `Net per sale` descending
