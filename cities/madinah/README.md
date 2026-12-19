# Living Madinah

Madinah (Medina) around the Prophet's Mosque, with Quba, Al-Qiblatayn and Mount Uhud, as one world on the Living
Boston engine: about 37 by 32 km at full ground detail, labelled in English with Arabic beside the names of districts
and mosques. No simulated street traffic is drawn around the Prophet's Mosque or Quba Mosque.

```sh
CITY=madinah npm run bake    # Geofabrik's GCC States extract, cut to the box, then the worldwide recipe
CITY=madinah npm run dev
CITY=madinah npm test
```

- **Aircraft** over Prince Mohammad bin Abdulaziz International.
- **Weather**: the engine's model weather, with observed weather at OEMA.
- **Air quality** through OpenAQ once `OPENAQ_API_KEY` is set.
- **Not yet**: the Haramain railway and Madinah Buses publish no open timetable or live positions, so their lines are
  drawn and nothing runs on them. See `TESTS.md`.
