# Campaign reporting

Local reporting for issue #20. Python 3.10+; no packages, network calls, credentials or tracking code. This consumes aggregate exports and does not change link management (#18) or click collection (#19).

## Export contract

Each file is a JSON array. Click and impression files contain one aggregate row per `(event_id, campaign_id, platform, date)`. Sum all links/posts in that bucket before exporting. Use the same timezone, campaign IDs and platform labels in both exports. Dates are `YYYY-MM-DD`; counts are non-negative integers. Include explicit zero rows when a measured bucket has no activity; absence means unknown.

Clicks:
```json
[{"event_id":"workshop-2026-09-20","campaign_id":"fall-workshop","platform":"instagram","date":"2026-09-18","clicks":25}]
```

Impressions:
```json
[{"event_id":"workshop-2026-09-20","campaign_id":"fall-workshop","platform":"instagram","date":"2026-09-18","impressions":500}]
```

Attendance (one row per meeting; aggregate counts only):
```json
[{"event_id":"workshop-2026-09-20","date":"2026-09-20","attendees":30}]
```

```sh
python reporting/campaign_report.py --clicks /private/clicks.json --impressions /private/impressions.json --attendance /private/attendance.json --start 2026-09-01 --end 2026-09-30 --output /private/report.json
python -m unittest discover -s reporting -p 'test_*.py'
```

The report groups campaigns by event and platform, includes daily evidence, and lists attendance once per event. Click-through rate is null if the export dates don't match or impressions are zero. Matching rows do not prove that an upstream export is complete. Flyers can have clicks with no impression denominator.

Attendance is related to a meeting, not attributed to a platform. Counts may include repeat clicks; this report deliberately does not call attendance/clicks a conversion rate. A linked meeting's attendance is retained even when its date is outside the selected campaign-activity window. There is no automated source sync until the analytics exporter and private submission access are available. Real exports and reports must remain outside the public repository.
