[![CrateCall — Forecast shortages. Borrow crates. Track returns.](public/cover.png)](https://dhruvmx.github.io/cratecall-demo/)

<p align="center"><strong><a href="https://dhruvmx.github.io/cratecall-demo/">Open the live dispatch desk ↗</a></strong> &nbsp; · &nbsp; <a href="#try-a-shift">Try a shift</a> &nbsp; · &nbsp; <a href="replica/backend.md">Backend guide</a></p>

## How many crates will be missing at pickup?

A truck arrives at 3 pm. The depot needs **80 clean crates**, has **44** on hand and expects **36** back. Will all 36 be ready in time?

CrateCall checks the five closest shifts on that route. In this example, the median is **18 ready**. The coordinator can arrange to borrow **18 crates** before the truck arrives.

[![The dispatch desk with a live estimate, pickup inputs and the five closest example shifts](images/dispatch.png)](https://dhruvmx.github.io/cratecall-demo/)

## Try a shift

1. **Delay the truck.** Switch on *Truck delayed*. The suggested loan rises from 18 to 36 because promised returns no longer count.
2. **Protect the lender.** Prepare a slip. Set the reserve to 30 against 60 clean. Only 30 are available, so the app blocks the 36-crate request. Restore the reserve to 20 and save.
3. **Close the loan.** In Loans, confirm the sample handover. Log a partial return and reload to see the remaining balance. Record the rest to close it.

| Prepare a slip | Reconcile returns | Review shifts |
|:---:|:---:|:---:|
| ![Stock and reserve check](images/slip.png) | ![Seven of eighteen returned](images/returns.png) | ![Shift log on a phone](images/shifts.png) |

## Start your own notebook

Choose **Use real data**. Log completed shifts in Shifts. Until there are five matching shifts, the planner assumes zero future returns and asks for a manual check. It ranks shifts by squared distance in hours and tens of crates due, then caps the median at today's due count. The range describes past observations.

The notebook works offline after the first online load. Use **Storage → Back up now** after edits. Save your recovery key privately. On another device choose **Use another key → Restore**. The backup includes shifts and loans. Use nonsensitive depot codes only.

The ten starting shifts are fictional. The planner assumes a single crate size and same-day pickup. A dispatcher confirms the physical handover with the lender. Forecast accuracy and savings have yet to be field-tested.

## Run locally

With Node 24 and npm installed, run

```sh
npm ci
npm run build
npm test
npm start
```

Open http://127.0.0.1:4545/. Run `node checks-ui.cjs` in a second terminal with Chrome installed. The [backend guide](replica/backend.md) covers integration testing and deployment.

Built with React, Vite, IndexedDB, Supabase, Lucide, Manrope, IBM Plex Mono and [React Bits CountUp](https://github.com/DavidHDev/react-bits) with Motion. [React Bits license](REACT-BITS-LICENSE.md).
