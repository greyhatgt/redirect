"""Combine aggregate exports without storing visitor or attendee identities."""

import argparse
from datetime import date
import json
from pathlib import Path


def iso_day(value):
    if not isinstance(value, str) or len(value) != 10:
        raise ValueError('dates must use YYYY-MM-DD')
    return date.fromisoformat(value)


def count(value):
    if type(value) is not int or value < 0:
        raise ValueError('counts must be non-negative integers')
    return value


def label(row, key):
    value = row.get(key)
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f'{key} must be a non-empty string')
    return value


def aggregate(rows, metric, start, end):
    if not isinstance(rows, list):
        raise ValueError(f'{metric} export must be a JSON array')
    entries = {}
    for row in rows:
        if not isinstance(row, dict):
            raise ValueError('each export row must be an object')
        key = tuple(label(row, field) for field in ('event_id', 'campaign_id', 'platform', 'date'))
        day = iso_day(key[3])
        value = count(row.get(metric))
        if key in entries:
            raise ValueError(f'duplicate {metric} row: {key}')
        entries[key] = (day, value)
    return {key: value for key, (day, value) in entries.items() if start <= day <= end}


def build_report(click_rows, impression_rows, attendance_rows, start, end):
    start, end = iso_day(start), iso_day(end)
    if start > end:
        raise ValueError('start must be on or before end')
    clicks = aggregate(click_rows, 'clicks', start, end)
    impressions = aggregate(impression_rows, 'impressions', start, end)
    if not isinstance(attendance_rows, list):
        raise ValueError('attendance export must be a JSON array')
    attendance = {}
    for row in attendance_rows:
        if not isinstance(row, dict):
            raise ValueError('each attendance row must be an object')
        event = label(row, 'event_id')
        if event in attendance:
            raise ValueError(f'duplicate attendance event: {event}')
        attendance[event] = (iso_day(row.get('date')), count(row.get('attendees')))

    groups = {}
    for key in sorted(clicks.keys() | impressions.keys()):
        event, campaign, platform, day = key
        group = groups.setdefault((event, campaign, platform), [])
        group.append({'date': day, 'clicks': clicks.get(key), 'impressions': impressions.get(key)})
    campaigns = []
    for (event, campaign, platform), days in groups.items():
        complete = all(d['clicks'] is not None and d['impressions'] is not None for d in days)
        total_clicks = sum(d['clicks'] or 0 for d in days)
        total_impressions = sum(d['impressions'] or 0 for d in days)
        campaigns.append({
            'event_id': event, 'campaign_id': campaign, 'platform': platform,
            'observed_clicks': total_clicks, 'observed_impressions': total_impressions,
            'matched_export_days': complete,
            'click_through_rate': total_clicks / total_impressions if complete and total_impressions else None,
            'days': days,
        })
    events = sorted({r['event_id'] for r in campaigns} | {
        event for event, (day, _) in attendance.items() if start <= day <= end
    })
    return {
        'period': {'start': start.isoformat(), 'end': end.isoformat()},
        'campaigns': campaigns,
        'events': [{
            'event_id': event,
            'observed_clicks': sum(r['observed_clicks'] for r in campaigns if r['event_id'] == event),
            'observed_impressions': sum(r['observed_impressions'] for r in campaigns if r['event_id'] == event),
            'meeting_date': attendance[event][0].isoformat() if event in attendance else None,
            'attendees': attendance[event][1] if event in attendance else None,
        } for event in events],
        'notes': [
            'Counts are aggregate totals, not unique people. Attendance is associated by event, not attributed to clicks.',
            'The date filter applies to campaign activity; a linked meeting may occur after the reporting period.',
            'Matched export days does not prove export completeness. Include explicit zero rows for observed zero activity.',
        ],
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for field in ('clicks', 'impressions', 'attendance'):
        parser.add_argument(f'--{field}', required=True, type=Path)
    parser.add_argument('--start', required=True)
    parser.add_argument('--end', required=True)
    parser.add_argument('--output', required=True, type=Path)
    args = parser.parse_args()
    try:
        data = [getattr(args, field).read_text(encoding='utf-8-sig') for field in ('clicks', 'impressions', 'attendance')]
        result = build_report(*(json.loads(value) for value in data), args.start, args.end)
        args.output.write_text(json.dumps(result, indent=2) + '\n', encoding='utf-8')
    except (OSError, ValueError, TypeError) as error:
        parser.exit(1, f'Report not generated: {error}\n')


if __name__ == '__main__':
    main()
