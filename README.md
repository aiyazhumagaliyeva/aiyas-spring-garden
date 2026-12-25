# Aiya's Spring Garden

An interactive garden. Type a name and it grows its own flower. The mouse moves the flowers like wind. Pick flowers, put them in a glass, arrange a bouquet and take a photo.

Designed and drawn in Figma by Aiya Zhumagaliyeva. Built with Claude.

## Run it

Open `index.html` in a browser. There is nothing to install.

Flowers are saved in a Google Sheet, so every visitor sees them. [SETUP.md](SETUP.md) shows how to connect it (about 5 minutes). Until then, flowers stay only in the visitor's own browser. Photos on the wall are kept in the visitor's own browser.

## Files

| File | What it does |
| --- | --- |
| `index.html` | Page and styles |
| `garden.js` | Flowers, wind, glass, studio, photo wall. Settings are at the top |
| `name-flower.js` | Turns a name into a flower |
| `safety.js` | Blocks hate, abuse and personal information in names |
| `config.js` | The address of your Google Sheet script |
| `save.js` | Saves and loads the flowers |
| `server/Code.gs` | The script that runs in the Google Sheet |
| `sound.js`, `*.mp3` | Music and small sounds |
| `art.js` | The drawings, packed into one picture. Made by `tools/bake.py` |
| `drawings/` | The original vector drawings from Figma |

## How a name becomes a flower

- First letter: color
- First vowel: light, classic or deep shade
- Sound: petal shape
- Vowels and last letter: type of plant

- Place: the first flowers are in the middle, newer ones grow around them. Names of the same color stand near each other

The same name always grows the same flower.

## Credits

Music: "Spring Garden Loops" from [Open Lo-Fi](https://github.com/btahir/open-lofi), public domain (CC0), made with AI (Suno) by its author. The camera, tape and leaf sounds are cut from [BigSoundBank](https://bigsoundbank.com) recordings 2822, 0299 and 1813, public domain (CC0).

The word list in `safety.js` is based on [LDNOOBW](https://github.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words) (CC BY 4.0), with changes. Logo font: Beth Ellen.
