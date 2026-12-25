# Aiya's Spring Garden

An interactive garden. Type a name and it grows its own flower. The mouse moves the flowers like wind. Pick flowers, put them in a glass, arrange a bouquet and take a photo.

Designed and drawn in Figma by Aiya Zhumagaliyeva. Built with Claude.

## Run it

Open `index.html` in a browser. There is nothing to install.

Saving flowers and photos for the next visit uses Claude's artifact storage. Outside Claude the garden works, but new flowers and the photo wall are gone when you close the page.

## Files

| File | What it does |
| --- | --- |
| `index.html` | Page and styles |
| `garden.js` | Flowers, wind, glass, studio, photo wall. Settings are at the top |
| `name-flower.js` | Turns a name into a flower |
| `safety.js` | Blocks hate, abuse and personal information in names |
| `art.js` | The drawings, packed into one picture. Made by `tools/bake.py` |
| `drawings/` | The original vector drawings from Figma |

## How a name becomes a flower

- First letter: color
- First vowel: light, classic or deep shade
- Sound: petal shape
- Vowels and last letter: type of plant

The same name always grows the same flower.

## Credits

The word list in `safety.js` is based on [LDNOOBW](https://github.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words) (CC BY 4.0), with changes. Logo font: Beth Ellen.
