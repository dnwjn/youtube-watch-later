<p align="center"><img src="assets/icon.png" width="150" alt="Social card of YouTube Watch Later"></p>

<h1 align="center">YouTube Watch Later</h1>

> Have you ever browsed YouTube and used that "Add to Watch Later" button? Me too.
>
> Are you annoyed when you want to use that button, but it is not there? Me too!
>
> Would you love to always have such a button, so you can instantly add videos to your Watch Later playlist? ME TOO!

YouTube Watch Later is a small extension that adds an "Add to Watch Later" button to videos on various pages and in the notification drawer. Simply install the extension, configure it to your likings inside the popup, and go add those videos to your Watch Later playlist!

## Installation

You can download the extension from the following stores:

|                                                                                        Chromium                                                                                        |                                                                                           Edge                                                                                            |                                                                          Firefox                                                                           |
|:--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------:|:-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------:|:----------------------------------------------------------------------------------------------------------------------------------------------------------:|
| <a href="https://chromewebstore.google.com/detail/youtube-watch-later/nmpfhocciajonacicdelpbhipglapgaa"><img src="assets/chrome-web-store.png" width="244" alt="Chrome Web Store"></a> | <a href="https://microsoftedge.microsoft.com/addons/detail/youtube-watch-later/hbceknmmffnemncljbkccfgcgnccbale"><img src="assets/edge-addons.png" width="244" alt="Microsoft Store"></a> | <a href="https://addons.mozilla.org/en-US/firefox/addon/youtube-watch-later/"><img src="assets/firefox-add-ons.svg" width="200" alt="Mozilla Add-ons"></a> |

Or, if you prefer to install the extension manually, you can download the latest release from [GitHub][GitHub latest].

## Locations

The button is available in the following locations:

| Location                                          | Description                                                                             | Since  |
|---------------------------------------------------|-----------------------------------------------------------------------------------------|--------|
| Video thumbnails                                  | Video thumbnails on the homepage, search results, channel pages, and other video lists. |        |
| Notification drawer                               | Video notifications in the notification drawer.                                         |        |
| Video player controls                             | Inside the video player controls, next to the like/dislike buttons.                     | v0.3.0 |
| Suggested video thumbnails (after video ends)     | Suggested video thumbnails at the end of a video.                                       | v0.4.0 |
| Suggested video thumbnails (next to/below player) | Suggested videos on the player page, next to the video (desktop) and below (mobile).    | v0.5.0 |

## Settings

### General

The following general settings can be configured:

| Setting                    | Description                                                                                      | Default  | Notes                                                   | Since  |
|----------------------------|--------------------------------------------------------------------------------------------------|----------|---------------------------------------------------------|--------|
| Mark notifications as read | Allow notifications to be marked as read when you add those videos to your Watch Later playlist. | disabled | Only affects the button inside the notification drawer. |        |
| Add by clicking the thumbnail | Add a video by clicking its thumbnail while holding a modifier key (`alt`, `ctrl`/`cmd`, `shift`) instead of opening it. Holding the key while hovering shows what a click will do. Choose `always` to make every thumbnail click add the video. | disabled | Ctrl/Cmd/Shift/Alt+click still opens the video when `always` is chosen. Only applies to thumbnail cards. | v1.0.0 |
| Logging                    | Allow the extension to send logs to your console. Could be useful for debugging purposes.        | disabled |                                                         |        |
| Language                   | Choose the language of the extension. See [Translations](#translations) for the available languages. | `auto`   | `auto` follows your browser language.                   | v1.0.0 |
| Open What's New on update  | Automatically open a new tab with the latest changes after an update.                            | enabled  |                                                         | v0.6.1 |

### Button

The following button settings can be configured:

| Setting    | Description                                                     | Default  |
|------------|-----------------------------------------------------------------|----------|
| Visibility | Set the visibility of the button to either `always` or `hover`. | `always` |
| Opacity    | Set the opacity of the button to either `full` or `half`.       | `full`   |

These settings do not affect the button inside the video player controls.

### Button position

The position of the button can be configured separately for each location it appears in:

| Location                  | Available positions                                    | Default     |
|---------------------------|--------------------------------------------------------|-------------|
| Grid videos               | `top left`, `top right`, `bottom left`, `bottom right` | `top left`  |
| Playlist videos           | `top left`, `top right`, `bottom left`, `bottom right` | `top left`  |
| Endscreen suggestions     | `top left`, `top right`, `bottom left`, `bottom right` | `top left`  |
| Player sidebar            | `top left`, `top right`, `bottom left`, `bottom right` | `top left`  |
| Notifications             | `top left`, `top right`, `bottom left`, `bottom right` | `top right` |
| Old endscreen suggestions | `top left`, `top right`, `bottom left`, `bottom right` | `top left`  |

## Translations

[![Translation status](https://hosted.weblate.org/widget/youtube-watch-later/extension/svg-badge.svg)](https://hosted.weblate.org/engage/youtube-watch-later/)

The extension is available in English, Danish, German, Spanish, French, Italian, Japanese, Dutch, Polish, Portuguese (Brazil), Portuguese (Portugal), Russian, Turkish and Ukrainian. By default it follows your browser language, and you can pick another language in the popup.

Translations are managed on [Weblate][Weblate]. Help improve a translation or add your language there, rather than editing `src/locales/*.yml` directly. `src/locales/en.yml` is the source and is only changed through pull requests.

A new language also needs an entry in `LANGUAGES` in `src/helpers/i18n.ts`, so please open an issue if yours is missing.

## Changelog

Please see the [changelog] for more information about what has changed recently.

## License

The scripts and documentation in this project are released under the [GPL-3.0 license][license].

[Chrome]: https://chrome.google.com/webstore/detail/youtube-watch-later
[Edge]: https://microsoftedge.microsoft.com/addons/detail/youtube-watch-later
[Firefox]: https://addons.mozilla.org/en-US/firefox/addon/youtube-watch-later
[GitHub latest]: https://github.com/dnwjn/youtube-watch-later/releases/latest
[Weblate]: https://hosted.weblate.org/engage/youtube-watch-later/
[changelog]: CHANGELOG.md
[license]: LICENSE.md
