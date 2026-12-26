# {{NAME}} Fuel

Regular gas prices for {{NAME}} County, Wisconsin, in a simple view built for your phone. Compare nearby stations, see when each price was reported, and check an estimated minimum price including markup and taxes.

This site uses the same code as [Dane Fuel](https://github.com/lisowskibraeden/dane-fuel), with county settings in [`site/county.js`](site/county.js).

## What it shows

- **An estimated minimum price** based on the {{TERMINAL}} terminal report, taxes and markup.
- **Station prices, lowest first**, with addresses, brand logos, report ages and source links.
- **Membership stations**, clearly labeled. **Include cash prices** compares eligible cash and credit quotes and uses the lower one.
- **Daily snapshots.** Reports older than 24 hours are excluded.
- **Preferred brands when prices tie:** Costco, then Woodman's, then Kwik Trip.

To install it, open the hosted site and choose **Share → Add to Home Screen** in Safari, or **Add to Home screen / Install** in Chrome.

## Turn it on

The free setup needs a **public repository**.

1. In **Settings → Pages**, set the source to **GitHub Actions**.
2. In **Settings → Secrets and variables → Actions → Variables**, create `ENABLE_FREE_UPDATES` with the value `true`.
3. In **Actions**, run **Refresh prices and deploy Pages** with the default inputs. The finished run shows the site address.

After that, station prices update at 5:00 AM Central and the terminal estimate at 10:35 AM. An hourly check retries only missing updates. GitHub can delay scheduled runs.

## The headline price

The headline is a **terminal-based estimate**, not a verified legal minimum for every station. It uses the latest AXXIS report for terminal {{TERMINAL_ID}} ({{TERMINAL}}) and treats {{PRODUCT}} as {{PRODUCT_LABEL}}:

`(wholesale + $0.184 federal tax + $0.309 state tax + $0.020 inspection fee + $0.025 assumed delivery) × 1.0918`

The result rounds upward to a tenth of a cent. The terminal is the nearest quoted market to the county's center, which may not be the closest one for a particular station. Kenosha, Milwaukee, Ozaukee, Racine, Washington and Waukesha counties use reformulated regular (87RE10) because [federal rules require it there](https://www.epa.gov/gasoline-standards/reformulated-gasoline). Other counties use conventional regular (ULC10).

Actual costs vary by retailer, and exceptions such as matching a competitor can permit lower prices. The [calculation notes](docs/minimum-calculation.md) cover the full state worksheet. See also [Wisconsin DATCP's guidance](https://datcp.wi.gov/Pages/Programs_Services/UnfairSalesAct.aspx).

The trend chart starts with terminal reports saved by [wisconsin-fuel](https://github.com/lisowskibraeden/wisconsin-fuel) from November 20, 2026. Missing days are not filled in.

## Price sources and coverage

Station reports come from GasBuddy searches of the communities listed in `site/county.js`. Kwik Trip, Stop N Go, 7-Eleven and Speedway prices also come from the chains themselves. When two sources list the same store, the newer quote is used.

Each address must be confirmed in {{NAME}} County by the chain's county field, the U.S. Census geocoder or the verified station list before it is ranked. Unmatched addresses, missing prices and source outages reduce coverage.

This is an independent project, not affiliated with GasBuddy or the station brands shown. Logos identify their respective brands.

## Run locally

Use Node.js 24 and Python 3:

```sh
npm ci
npm test
npm run serve
```

Open [localhost:8080](http://localhost:8080/). To collect prices on Linux:

```sh
npx playwright install --with-deps chrome
xvfb-run -a npm run collect -- --headed --chrome --standard-chrome --require-gasbuddy
```

## Change the settings

- **Communities searched:** edit `towns` in `site/county.js`. Each one adds at least 10 seconds to a run, and runs stop at 15 minutes.
- **Page text:** edit `templates/index.html`, then run `npm run setup -- {{SLUG}}`. Saved data is kept.

## Optional recovery clock

**Fuel recovery clock** is a fallback for days when GitHub drops scheduled runs. To use it, create environments `fuel-clock-1`, `fuel-clock-15` and `fuel-clock-60` with wait timers of 1, 15 and 60 minutes, set the variable `ENABLE_FUEL_CLOCK` to `true`, and start the workflow once. Set the variable to `false` to stop it.
