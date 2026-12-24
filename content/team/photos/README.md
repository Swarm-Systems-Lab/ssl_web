# Team photos

Group photos of the lab, shown as a carousel at the top of `/team`.

Drop pictures straight in here - there is nothing to list anywhere. They appear
in file-name order, so a number in front keeps them in the order you want:

```
content/team/photos/
  01-2026-05-lab-retreat.jpg
  02-field-day.jpg
```

The caption under each picture is written in [`media.yaml`](media.yaml), next to
the pictures. A picture that is not in it has no caption: the file name is never
shown.

Files starting with `_` are skipped, so `_originals/` or `_raw-group-shot.jpg`
is somewhere to keep the full-size version.

An empty folder means no carousel: the page starts with the people instead.
