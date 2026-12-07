"""A fresh checkout: ./run.sh installs what it needs and starts the app or, with --studio, the pack workshop, which says why when only scripted replies answer."""
import os
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
# Stands in for every Python: writes down how it was called, and "-m venv DIR" leaves a copy of itself as DIR/bin/python.
STUB = '''#!/bin/sh
echo "$(basename "$0") $*" >> "$LOG"
if [ "$1" = "-m" ] && [ "$2" = "venv" ]; then mkdir -p "$3/bin" && cp "$0" "$3/bin/python"; fi
if [ -n "${FAIL:-}" ]; then case "$*" in *"$FAIL"*) exit 1;; esac; fi
'''


AGENT = ['python3.12 -m venv .agent-venv', 'python -m pip install -r requirements-agent.txt', 'python -m playwright install chromium']
STUDIO = ['python3 -m venv .venv', 'python -m pip install -r requirements-app.txt']


class RunScriptTest(unittest.TestCase):
    """./run.sh is the app (Jaeger Agent's desktop on this repository), --body the agent in a body with no desktop,
    --packs the Packs space, --studio the older Studio."""

    def run_sh(self, *args, pythons=('python3', 'python3.12'), fail='', again=False, ok=True):
        """Run run.sh in an empty folder with stub Pythons; returns (what was called, stderr)."""
        if not again:
            self.dir = Path(tempfile.mkdtemp()).resolve(); self.addCleanup(shutil.rmtree, self.dir, True)
            shutil.copy(ROOT / 'run.sh', self.dir)
            (self.dir / 'bin').mkdir()
            for name in pythons:
                (self.dir / 'bin' / name).write_text(STUB); (self.dir / 'bin' / name).chmod(0o755)
        log = self.dir / 'log'; log.unlink(missing_ok=True)
        done = subprocess.run(['/bin/sh', str(self.dir / 'run.sh'), *args], capture_output=True, text=True,
                              env={'PATH': f'{self.dir}/bin:/bin:/usr/bin', 'LOG': str(log), 'FAIL': fail})
        (self.assertEqual if ok else self.assertNotEqual)(done.returncode, 0, done.stderr)
        return (log.read_text().splitlines() if log.exists() else []), done.stderr

    def launcher(self, *more):
        return ' '.join(['python -m jaeger_agent.ui.desktop --project', str(self.dir),
                         '--state-dir', str(self.dir / '.jaeger-avatar/agent'), '--port 8796', '--title Jaeger Avatar', *more])

    # the app
    def backend(self, *more):
        return ' '.join(['python backend --no-open --start --project', str(self.dir),
                         '--state-dir', str(self.dir / '.jaeger-avatar/agent'), '--port 8796', *more])

    def test_the_app_starts_this_repositorys_backend_then_opens_the_window_on_it(self):
        self.run_sh()
        (self.dir / 'backend').mkdir(); (self.dir / 'backend/__main__.py').write_text('')
        self.assertEqual(self.run_sh(again=True)[0], [self.backend(), self.launcher()])

    def test_the_backend_runs_alone_and_hands_out_the_screen_once_it_is_built(self):
        self.run_sh()
        self.assertEqual(self.run_sh('--backend', again=True)[0], [self.backend()])
        (self.dir / 'ui/desktop/dist').mkdir(parents=True); (self.dir / 'ui/desktop/dist/index.html').write_text('')
        self.assertEqual(self.run_sh('--backend', again=True)[0], [self.backend('--ui ui/desktop/dist')])

    def test_a_fresh_checkout_gets_the_agent_and_its_browser_then_starts_the_app(self):
        calls, _ = self.run_sh('--page', 'avatars')
        self.assertEqual(calls, AGENT + [self.launcher('--page avatars')])

    def test_body_runs_the_agent_in_a_body_with_no_desktop(self):
        self.run_sh()
        self.assertEqual(self.run_sh('--body', '--avatar', 'vita', again=True)[0],
                         [f'python -m jaeger_agent.body.launcher --project {self.dir} --state-dir .jaeger-avatar --avatar vita'])

    def test_omni_runs_the_same_backend_and_window_on_omnis_environment_and_runtime(self):
        self.run_sh()
        _, err = self.run_sh('--omni', again=True, ok=False)
        self.assertIn('No Jaeger Agent Omni environment', err)
        (self.dir / 'backend').mkdir(); (self.dir / 'backend/__main__.py').write_text('')
        omni = self.dir / 'bin/python'      # any Python on the path stands in for Omni's
        shutil.copy(self.dir / 'bin/python3', omni)
        done = subprocess.run(['/bin/sh', str(self.dir / 'run.sh'), '--omni', '--backend'], capture_output=True, text=True,
                              env={'PATH': f'{self.dir}/bin:/bin:/usr/bin', 'LOG': str(self.dir / 'log'), 'FAIL': '',
                                   'JAEGER_OMNI_PYTHON': str(omni)})
        self.assertEqual(done.returncode, 0, done.stderr)
        self.assertEqual((self.dir / 'log').read_text().splitlines()[-1],
                         f'python backend --no-open --start --project {self.dir} --state-dir {self.dir}/.jaeger-avatar/omni '
                         '--port 8796 --runtime-factory jaeger_omni_v2.standard_runtime:create_runtime')

    def test_a_second_run_installs_nothing(self):
        self.run_sh()
        self.assertEqual(self.run_sh(again=True)[0], [self.launcher()])

    def test_python_3_11_serves_when_3_12_is_absent(self):
        self.assertIn('python3.11 -m venv .agent-venv', self.run_sh(pythons=('python3', 'python3.11'))[0])

    def test_without_a_python_the_agent_can_use_the_app_does_not_start_and_says_why(self):
        calls, err = self.run_sh(pythons=('python3',), ok=False)
        self.assertEqual(calls, [])
        self.assertIn('Python 3.11 or 3.12', err)

    def test_an_agent_install_that_fails_stops_the_app_and_is_tried_again_next_run(self):
        calls, err = self.run_sh(fail='requirements-agent.txt', ok=False)
        self.assertNotIn('launcher', ' '.join(calls))
        self.assertFalse((self.dir / '.agent-venv').exists())
        self.assertIn('tries again', err)
        self.assertIn('python3.12 -m venv .agent-venv', self.run_sh(again=True)[0])

    # the Packs space
    def test_packs_runs_in_the_agents_environment_on_the_animation_module(self):
        calls, _ = self.run_sh('--packs', '--port', '1')
        self.assertEqual(calls, AGENT + ['python -m jaeger_avatar.workshop --port 1'])
        self.assertEqual(self.run_sh('--packs', again=True)[0], ['python -m jaeger_avatar.workshop'])

    # the older Studio
    def test_studio_on_a_fresh_checkout_gets_its_own_environment_and_the_agent_then_starts(self):
        calls, _ = self.run_sh('--studio', '--port', '1')
        self.assertEqual(calls, STUDIO + AGENT + ['python -m jaeger_avatar --port 1'])

    def test_studio_scripted_asks_for_no_agent(self):
        calls, _ = self.run_sh('--studio', '--scripted')
        self.assertEqual(calls, STUDIO + ['python -m jaeger_avatar --scripted'])

    def test_studio_without_a_python_the_agent_can_use_still_starts_and_says_so(self):
        calls, err = self.run_sh('--studio', pythons=('python3',))
        self.assertEqual(calls[-1], 'python -m jaeger_avatar')
        self.assertNotIn('.agent-venv', ' '.join(calls))
        self.assertIn('Python 3.11 or 3.12', err); self.assertIn('Scripted replies only', err)

    def test_studio_with_an_agent_install_that_fails_still_starts_and_tries_again_next_run(self):
        calls, err = self.run_sh('--studio', fail='requirements-agent.txt')
        self.assertEqual(calls[-1], 'python -m jaeger_avatar')
        self.assertFalse((self.dir / '.agent-venv').exists())
        self.assertIn('Scripted replies only', err)
        self.assertIn('python3.12 -m venv .agent-venv', self.run_sh('--studio', again=True)[0])

    def test_a_studio_install_that_fails_stops_and_is_tried_again_next_run(self):
        self.run_sh('--studio', pythons=('python3',), fail='requirements-app.txt', ok=False)
        self.assertFalse((self.dir / '.venv').exists())


class PinsTest(unittest.TestCase):
    def test_the_agent_and_its_voice_hearing_and_body_are_pinned_to_commits(self):
        pins = dict(re.findall(r'^([\w-]+)(?:\[[\w,-]+\])? @ git\+https://github\.com/JenkinsRobotics/([\w-]+)\.git@[0-9a-f]{40}$',
                               (ROOT / 'requirements-agent.txt').read_text(), re.M))
        self.assertEqual(pins, {'jaeger-os': 'JaegerOS', 'jaeger-agent': 'jaeger-module-agent',
                                'jaeger-kokoro-tts': 'jaeger-module-kokoro', 'jaeger-whisper-stt': 'jaeger-module-whisper',
                                'jaeger-animation': 'jaeger-module-animation'})


class WhyScriptedTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        os.environ.setdefault('JAEGER_AVATAR_CONTROL_TOKEN', 'T')
        sys.path.insert(0, str(ROOT / 'app'))
        import server
        cls.server = server

    def why(self, process=None, models=('m',), env=None, why=''):
        host = mock.Mock(process=process, why=why)
        with mock.patch.object(self.server, 'agent_host', host), mock.patch.dict(self.server.MODELS, {m: m for m in models}, clear=True), \
                mock.patch.dict(os.environ, env or {}):
            return self.server.why_scripted()

    def test_nothing_to_say_while_the_agent_runs(self):
        self.assertEqual(self.why(process=mock.Mock(poll=lambda: None)), '')

    def test_started_scripted(self):
        self.assertIn('--scripted', self.why(env={'NORI_BRAIN': 'scripted'}))

    def test_no_agent_installed(self):
        self.assertIn('not installed', self.why(process=None))

    def test_no_model_file(self):
        with mock.patch.object(self.server, 'LOOP', False):   # the older path: this app looks for the file itself
            self.assertIn('no model file', self.why(process=mock.Mock(poll=lambda: None), models=()))
        with mock.patch.object(self.server, 'LOOP', True):    # the voice loop: the model is Jaeger Agent's to find, and its worker stops if it cannot
            self.assertEqual(self.why(process=mock.Mock(poll=lambda: None), models=()), '')
            self.assertIn('the agent stopped', self.why(process=mock.Mock(poll=lambda: 1), models=()))
            self.assertEqual(self.why(process=mock.Mock(poll=lambda: 1), models=(), why='the file it wants is not here: /x/y.gguf'), 'the file it wants is not here: /x/y.gguf')   # the worker's own reason, when it gave one

    def test_the_agent_stopped(self):
        self.assertIn('agent.log', self.why(process=mock.Mock(poll=lambda: 1)))


if __name__ == '__main__':
    unittest.main()
