```
Usage: deemix [options] [url]

A CLI wrapper for deemix

Arguments:
  url                   The URL of the track or playlist

Options:
  -V, --version         output the version number
  -p, --path <path>     Downloads in the given folder
  -b, --bitrate <type>  Overrides the default bitrate selected
  --portable            Creates the config folder in the same directory where the script is launched
  --login               Logs in through your browser first (Chrome, Edge, Brave or Chromium)
  -h, --help            display help for command
```

## Logging in through your browser

`deemix --login` opens Deezer's login page in a temporary browser profile. Log in
and close the browser (on macOS, quit it); the login is then saved for next time.
This needs a desktop, so it doesn't work inside the Docker container.
