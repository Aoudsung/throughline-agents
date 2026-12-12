"""End-to-end scientific decision checks using isolated, project-local SQLite."""
import importlib.util
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / 'skills/codex-research-orchestrator/scripts/research_memory.py'
spec = importlib.util.spec_from_file_location('research_memory', SCRIPT)
memory = importlib.util.module_from_spec(spec)
spec.loader.exec_module(memory)


class ResearchFocusTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.project = Path(tmp.name).resolve()
        (self.project / 'controls.md').write_text('Hold the protocol fixed.')
        self.mem = memory.Memory(self.project, ['controls.md'])
        self.addCleanup(self.mem.close)

    def save(self, kind, **fields):
        data = dict(title='Temporal validity', summary='Recover the missing log', scope='f3', author='lead',
                    body='Join requests against the availability log, count missing and future rows.', kind=kind)
        return self.mem.save({**data, **fields})['id']

    def question(self, blocks=None, cost='small', impact=None, **fields):
        steps = ['pilot'] if blocks is None else blocks
        return self.save('question', probe={
            'a': {'prediction': 'Future rows', 'action': 'Rebuild features', 'stop': steps},
            'b': {'prediction': 'No future or missing rows', 'action': 'Check gain'},
            'blocks': steps, 'cost': cost, 'owner': 'data',
            **({'impact': impact} if impact is not None else {})}, **fields)

    def test_scientific_consequence_outweighs_job_count_and_survives_handoff(self):
        routine = self.question(['report', 'index', 'labels'], scope='appendix')
        impact = 'A matched null result would contradict the memory mechanism.'
        main = self.question(['retrain'], cost='large', impact=impact)
        view = self.mem.focus()
        self.assertEqual(view['current']['id'], main)
        self.assertEqual(view['current']['impact'], impact)
        self.assertEqual(view['other_pending'], [routine])
        self.assertEqual({row['id'] for row in view['hold']}, {routine, main})
        self.assertIn(impact, self.mem.database_context()['text'])
        self.assertNotIn(impact, self.mem.database_context(profile='analysis', allow=[self.evidence()])['text'])
        cli = SCRIPT.with_name('research_setup.py')
        out = subprocess.check_output([sys.executable, '-B', str(cli), 'focus', '--project', str(self.project)], text=True)
        self.assertIn(impact, out)
        self.decide(main, self.evidence(), outcome='a')
        self.assertEqual(self.mem.focus()['current']['id'], routine)
        with self.assertRaisesRegex(memory.MemoryError, 'impact'):
            self.question(impact='  ')

    def test_historical_delivery_request_is_preserved_with_its_scope(self):
        text = 'Active constraint: fixed split.\nPrevious handoff: PDF only.'
        (self.project / 'controls.md').write_text(text)
        for packet in (self.mem.database_context(), self.mem.database_context(profile='analysis', allow=[self.evidence()])):
            self.assertIn(text, packet['text'])
            self.assertIn(memory.CONTEXT_SCOPE, packet['text'])
        self.assertEqual((self.project / 'controls.md').read_text(), text)
        self.assertFalse(list(self.project.rglob('*.pdf')))

    def evidence(self, **fields):
        return self.save('evidence', **{'origin': 'logs/counts.csv#v1', **fields})

    def decide(self, q, evidence, outcome='a', addressed=None, **fields):
        return self.save('decision', **fields, probe={
            'question': q, 'outcome': outcome, 'evidence': [evidence], 'addressed': addressed or {}})

    def test_priority_hold_and_independent_step(self):
        slow = self.question(cost='large')
        quick = self.question(scope='f4')
        blocking = self.question(['train', 'report'], cost='large')
        self.assertEqual(self.mem.focus()['current']['id'], blocking)
        e = self.evidence()
        self.decide(blocking, e)
        state = self.mem.focus()
        self.assertEqual(state['current']['id'], quick)
        self.assertEqual(state['other_pending'], [slow])
        self.assertEqual(state['stop'], [{'id': blocking, 'scope': 'f3', 'steps': ['train', 'report']}])
        self.assertEqual(state['decided'][0]['next'], 'Rebuild features')
        self.assertEqual({entry['scope'] for entry in state['hold']}, {'f3','f4'})
        self.assertNotIn('dictionary', str(state))

    def test_same_prediction_or_same_action_is_not_a_probe(self):
        for field in ['prediction', 'action']:
            a = dict(prediction='Time leak', action='Stop')
            b = dict(prediction='Complete coverage', action='Continue')
            b[field] = '  ' + a[field].upper()
            with self.assertRaisesRegex(memory.MemoryError, 'distinct'):
                self.save('question', probe={'a': a, 'b': b})
        self.assertIsNone(self.mem.focus())

    def test_unresolved_and_invalid_keep_branches_open(self):
        q = self.question()
        e = self.evidence()
        d = self.decide(q, e, 'invalid')
        self.assertEqual(self.mem.focus()['current']['state'], 'invalid')
        next_d = self.decide(q, e, 'inconclusive', supersedes=d, reason='Protocol valid, coverage unclear')
        self.assertEqual(self.mem.focus()['current']['next'], 'Recover the missing log')
        self.assertEqual(self.mem.focus()['current']['hold'], ['pilot'])
        newer = self.evidence()
        self.decide(q, newer, 'b', supersedes=next_d, reason='Recovered the full table')
        final = self.mem.focus()
        self.assertIsNone(final['current'])
        self.assertEqual(final['decided'][0]['next'], 'Check gain')
        self.assertEqual(final['stop'], [])

    def test_decision_revision_does_not_hide_objections_or_create_cycles(self):
        q, e = self.question(), self.evidence()
        d = self.decide(q, e)
        self.save('evaluation', relations=[dict(type='supports', target=d)])
        self.assertFalse(self.mem.focus()['current'])
        critique = self.save('evaluation', depends_on=[d], relations=[dict(type='refutes', target=d)])
        self.assertEqual(self.mem.focus()['current']['unassessed'], [critique])
        copy = self.decide(q, e, supersedes=d, reason='Reword')
        self.assertEqual(self.mem.focus()['current']['state'], 'assess')
        self.assertEqual(self.mem.focus()['stop'], [])
        self.decide(q, e, 'b', supersedes=copy, reason='Corrected sign',
                    addressed={str(critique): 'Verified sign in raw log'},
                    relations=[dict(type='refutes', target=copy)])
        self.assertIsNone(self.mem.focus()['current'])

    def test_question_evidence_and_claim_lineage(self):
        q, e = self.question(), self.evidence()
        claim = self.save('claim')
        objection = self.save('evaluation', relations=[dict(type='limits', target=q)])
        another = self.save('evaluation', relations=[dict(type='conflicts', target=e)])
        new_q = self.question(supersedes=q, reason='Clarify wording')
        new_e = self.evidence(supersedes=e, reason='Correct units')
        self.decide(new_q, new_e, depends_on=[claim])
        third = self.save('evaluation', relations=[dict(type='refutes', target=claim)])
        self.assertEqual(self.mem.focus()['current']['unassessed'], [objection, another, third])
        with self.assertRaises(memory.MemoryError):
            self.decide(q, new_e)

    def test_scope_and_provenance_gate_and_retry(self):
        q = self.question(external_key='open')
        self.assertEqual(q, self.question(external_key='open'))
        for invalid in (self.save('evaluation'), self.save('evidence'), self.evidence(scope='f4')):
            with self.assertRaises(memory.MemoryError):
                self.decide(q, invalid)
        e = self.evidence()
        self.decide(q, e, external_key='confirm')
        self.decide(q, e, external_key='confirm')
        with self.assertRaises(memory.MemoryError):
            self.decide(q, e, 'b')
        self.mem.withdraw(e, 'Broken controls')
        self.assertEqual(self.mem.focus()['current']['state'], 'recheck')

    def test_file_drift_does_not_publish_stale_action(self):
        q = self.question()
        filename = self.project / 'source.txt'
        filename.write_text('Initial data')
        legacy = dict(kind='evidence', title='log', summary='log', scope='f3', source='source.txt')
        e = self.mem.remember(legacy)
        with self.assertRaises(memory.MemoryError):
            self.mem.remember({**legacy, 'kind':'question', 'supersedes':q, 'reason':'rewrite'})
        filename.write_text('Corrected data')
        with self.assertRaisesRegex(memory.MemoryError, 'sources changed'):
            self.decide(q, e)
        filename.write_text('Initial data')
        self.decide(q, e)
        filename.unlink()
        self.assertEqual(self.mem.focus()['current']['state'], 'recheck')

    def test_restart_isolation_and_export(self):
        evidence = self.evidence()
        proposal = self.save('proposal')
        q = self.question(title='LEAD-ONLY strategy')
        for profile, options in [('analysis', {'allow':[evidence]}),
                                 ('review', {'allow':[evidence,proposal], 'target':proposal})]:
            result = self.mem.database_context(profile=profile, **options)
            self.assertNotIn('LEAD-ONLY', json.dumps(result))
        self.assertIn('[Research focus]',self.mem.database_context()['text'])
        out = subprocess.check_output([sys.executable, str(SCRIPT),'--project',str(self.project),'focus','--id',str(q)])
        self.assertEqual(json.loads(out),self.mem.focus(q))
        other = self.project / 'copy'
        other.mkdir()
        (other / 'controls.md').write_text('Hold the protocol fixed.')
        (other / 'dump.jsonl').write_text(self.mem.export_data()['text'])
        memory.dispatch('init', other, {'controls':['controls.md']})
        memory.dispatch('restore', other, {'source':'dump.jsonl'})
        self.assertEqual(memory.dispatch('focus',other,{}),self.mem.focus())

    def test_supplemental_observation_returns_invalid_test_to_assessment(self):
        q = self.question()
        e = self.evidence()
        self.decide(q, e, 'invalid')
        supplement = self.evidence(relations=[dict(type='supports', target=q)])
        state = self.mem.focus()
        self.assertEqual(state['current']['state'], 'assess')
        self.assertEqual(state['current']['unassessed'], [supplement])
        self.assertEqual(state['current']['hold'], ['pilot'])
