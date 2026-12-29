# DDInter reference data notice

The compressed file `backend/config/ddinter-reference.json.gz` contains data
from **DDInter 2.0**, Computational Biology & Drug Design Group.

- Original source: <https://ddinter2.scbdd.com/>
- Public downloads: <https://ddinter2.scbdd.com/download/>
- Source terms: <https://ddinter2.scbdd.com/terms/>
- Data license: **Creative Commons Attribution-NonCommercial-ShareAlike 4.0
  International (CC BY-NC-SA 4.0)**,
  <https://creativecommons.org/licenses/by-nc-sa/4.0/>
- Reference publication: *DDInter 2.0: an enhanced drug interaction resource
  with expanded data coverage, new interaction types, and improved user
  interface*, <https://pmc.ncbi.nlm.nih.gov/articles/PMC11701621/>.

This copy is provided for the university project's **non-commercial educational
reference**. This notice covers the DDInter data, including its normalized form;
it does not purport to relicense the rest of the application. Retain attribution,
source links, license and change notices when sharing the data. Commercial reuse,
including distribution with a hospital sale, requires resolving permissions with
the rights holder. The public download permission is not clinical validation or
endorsement of this application.

## Changes made

Downloaded the eight CSV files published on the official download page (groups
A, B, D, H, L, P, R and V). Extracted the published IDs, names and severity levels;
normalized unordered pairs; removed identical duplicate pairs; sorted and
compressed the result as JSON. Names and severity levels were not rewritten.
No medical management advice, mechanisms or allergy rules were generated.

The archive records retrieval time, the update date displayed on the source
homepage, original URLs, row counts and SHA-256 hashes for each downloaded file.
The initial snapshot contains 1,939 drug IDs and 160,235 unique pairs. These are
counts of the **partial public downloads**, not the entire DDInter database.
Retrieval date is not the medical content's update date. Absence of a pair does
not establish absence of an interaction. The data is incomplete and may contain
errors, as explained in the source disclaimer.

To reproduce the normalized copy from the official files:

```powershell
cd backend
npm run reference:import
```

Review the source's current terms and update date before refreshing. Review and
commit the new archive separately; updates are not automatic or a live service.
