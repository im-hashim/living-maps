# Living Qatar

The whole Qatar peninsula as one world on the Living Boston engine: about 99 by 194 km, kept at 20 height samples a km.
The map is labelled in English, with Arabic beside the names of towns and districts.

```sh
CITY=qatar npm run bake    # Geofabrik's GCC States extract, cut to the box, then the worldwide recipe
CITY=qatar npm run dev
CITY=qatar npm test
```

- **Aircraft** over Hamad International, from adsb.fi and adsb.lol, and **ships** in the Gulf once an AIS key is set.
- **Weather**: the engine's model weather, with observed weather at OTHH and OTBD.
- **Air quality** through OpenAQ once `OPENAQ_API_KEY` is set.
- **Not yet**: Doha Metro, the Lusail tram and Karwa buses publish no open timetable or live positions, so their lines
  are drawn and nothing runs on them. See `TESTS.md`.
