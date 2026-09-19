import unittest
from campaign_report import build_report


def row(metric, value, **changes):
    return dict(event_id='meeting-1', campaign_id='fall', platform='instagram', date='2026-09-18', **{metric: value}) | changes


class ReportingTests(unittest.TestCase):
    def report(self, clicks, impressions, attendance=None, start='2026-09-01', end='2026-09-30'):
        return build_report(clicks, impressions, attendance or [], start, end)

    def test_matched_rates_and_single_event_attendance(self):
        report = self.report([row('clicks', 5), row('clicks', 3, platform='linkedin')],
                             [row('impressions', 100), row('impressions', 30, platform='linkedin')],
                             [{'event_id': 'meeting-1', 'date': '2026-09-20', 'attendees': 12}])
        self.assertEqual([r['click_through_rate'] for r in report['campaigns']], [.05, .1])
        self.assertEqual(len(report['events']), 1)
        self.assertEqual(report['events'][0]['attendees'], 12)
        self.assertEqual(report['events'][0]['observed_clicks'], 8)

    def test_unmatched_dates_do_not_produce_rate(self):
        campaign = self.report([row('clicks', 5)], [row('impressions', 100, date='2026-09-19')])['campaigns'][0]
        self.assertIsNone(campaign['click_through_rate'])
        self.assertFalse(campaign['matched_export_days'])
        self.assertIsNone(campaign['days'][0]['impressions'])

    def test_zero_clicks_differ_from_missing_and_zero_denominator(self):
        self.assertEqual(self.report([row('clicks', 0)], [row('impressions', 100)])['campaigns'][0]['click_through_rate'], 0)
        self.assertIsNone(self.report([row('clicks', 0)], [row('impressions', 0)])['campaigns'][0]['click_through_rate'])

    def test_date_filter_and_attendance_only_events(self):
        report = self.report([row('clicks', 5)], [], [{'event_id': 'meeting-2', 'date': '2026-09-20', 'attendees': 4}], start='2026-09-19')
        self.assertEqual(report['campaigns'], [])
        self.assertEqual(report['events'][0]['event_id'], 'meeting-2')

    def test_duplicate_inputs_rejected(self):
        with self.assertRaises(ValueError):
            self.report([row('clicks', 5)] * 2, [])
        with self.assertRaises(ValueError):
            self.report([], [], [{'event_id': 'x', 'date': '2026-09-20', 'attendees': 2}] * 2)

    def test_invalid_counts_dates_and_structures(self):
        for value in (-1, True, 1.5, '2', None):
            with self.subTest(value=value), self.assertRaises(ValueError):
                self.report([row('clicks', value)], [])
        for day in ('2026-02-30', '20260918'):
            with self.subTest(day=day), self.assertRaises(ValueError):
                self.report([row('clicks', 1, date=day)], [])
        with self.assertRaises(ValueError):
            self.report({}, [])
        with self.assertRaises(ValueError):
            self.report([], [], start='2026-10-01')


if __name__ == '__main__':
    unittest.main()
