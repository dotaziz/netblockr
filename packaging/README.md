# NetBlockr Background Service

These unit templates run the `netblockr daemon` command as a normal,
visible system service — it shows up in `systemctl status` / Activity
Monitor / `ps` like any other background service (a sync client, a print
spooler, etc.). It is not hidden, and the GUI/CLI both continue to work
fine without it installed; installing it just means scheduled rules keep
firing when the GUI window is closed, and the CLI/GUI stop racing each
other on the SQLite file directly.

## Linux (systemd)

```sh
sudo cp packaging/linux/netblockr.service /etc/systemd/system/netblockr.service
# Edit ExecStart in the unit file to point at your actual install path first.
sudo systemctl daemon-reload
sudo systemctl enable --now netblockr
sudo systemctl status netblockr
```

To stop and remove:

```sh
sudo systemctl disable --now netblockr
sudo rm /etc/systemd/system/netblockr.service
```

## macOS (launchd)

```sh
sudo cp packaging/macos/com.netblockr.daemon.plist /Library/LaunchDaemons/
# Edit ProgramArguments in the plist to point at your actual install path first.
sudo launchctl load -w /Library/LaunchDaemons/com.netblockr.daemon.plist
sudo launchctl list | grep netblockr
```

To stop and remove:

```sh
sudo launchctl unload -w /Library/LaunchDaemons/com.netblockr.daemon.plist
sudo rm /Library/LaunchDaemons/com.netblockr.daemon.plist
```

## Windows

Not yet templated. The `netblockr daemon` command works the same way on
Windows (foreground process serving RPC on 127.0.0.1:47820 + the schedule
loop) — wrap it with `sc.exe create` or NSSM to run it as a Windows
Service.
