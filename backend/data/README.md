# Address areas

`areas.json.gz` lists the electorates, council and statistical areas of every street in Australia. `scripts/build-areas.py` makes it. It holds no person's details.

It is adapted from:

- G-NAF © [Geoscape Australia](https://geoscape.com.au/legal/data-copyright-and-disclaimer/) licensed by the Commonwealth of Australia under the [Open Geo-coded National Address File (G-NAF) End User Licence Agreement](https://data.gov.au/data/dataset/geocoded-national-address-file-g-naf). That licence doesn't allow G-NAF to be used to compile addresses for sending mail unless each is checked against another source.
- Administrative Boundaries © [Geoscape Australia](https://geoscape.com.au/legal/data-copyright-and-disclaimer/) licensed by the Commonwealth of Australia under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/).
- Australian Statistical Geography Standard, Edition 3 © Australian Bureau of Statistics, under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/).

All three come through [gnaf-loader](https://github.com/minus34/gnaf-loader), November 2026 release.
