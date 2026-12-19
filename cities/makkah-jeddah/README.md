# Living Makkah and Jeddah

Makkah, the holy sites of Mina, Muzdalifah and Arafat, and Jeddah on the Red Sea as one world on the Living Boston
engine: about 98 by 66 km at full ground detail, labelled in English with Arabic beside the names of districts and
holy sites. No simulated street traffic is drawn around Masjid al-Haram or the holy sites.

```sh
CITY=makkah-jeddah npm run bake    # Geofabrik's GCC States extract, cut to the box, then the worldwide recipe
CITY=makkah-jeddah npm run dev
CITY=makkah-jeddah npm test
```

- **Aircraft** over King Abdulaziz International, and **ships** off Jeddah once an AIS key is set.
- **Weather**: the engine's model weather, with observed weather at OEJN.
- **Air quality** through OpenAQ once `OPENAQ_API_KEY` is set.
- **Not yet**: the Haramain railway, Makkah Bus, Jeddah's buses and the Al Mashaaer metro publish no open timetable or
  live positions, so their lines are drawn and nothing runs on them. See `TESTS.md`.
