# CrateCall
A small offline decision aid for a produce collection centre. [Try the simulated shift](https://dhruvmx.github.io/cratecall-demo/).

## Reproduce a decision
Open index.html in a browser. No dependencies, external services or credentials are required. The ten records are synthetic. The nearest five same-route examples are ranked by squared Euclidean distance with a scale of ten crates per hour. The model uses the median number ready for loading, capped at today's promised returns. The observed range is descriptive.

Try delaying the truck. The suggested request changes from 18 to 36. On a new route the forecast is withheld, and the clerk must call the depot. Nothing is sent to a real lender.

## Limits and tests
Run node test.cjs. It checks 755,973 input combinations plus three reference cases. These verify arithmetic and fallback behavior. They do not establish real-world prediction accuracy. The demo uses a fixed pickup time, one crate type and a synthetic example history. A pilot should compare against a simple route median and a due-date ledger in time order, tracking unfilled demand and unused loans separately.
