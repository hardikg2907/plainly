/** The program that the reader runs: it starts another small program on the computer, in a container, and in a closed container. */
export const OWN_CLOSED = `"""Run a small program three times: on your computer, in a container, and in a closed container.

Needs podman (https://podman.io) or docker, and it must be started.
Run:  SHOP_KEY=secret-123 python3 closed.py
"""
import pathlib, shutil, subprocess, sys, uuid

# Say a model wrote this program. It only looks, and it deletes its one test file again.
PROGRAM = '''
import os, pathlib, socket, sys

def tell(what, look):
    try:
        print("  works:", what, "->", look())
    except Exception as error:
        print("  fails:", what, "->", type(error).__name__)

def connect():
    socket.create_connection(("example.com", 443), timeout=5).close()
    return "connected"

def write():
    file = pathlib.Path("closed-test.txt")
    file.write_text("x")
    file.unlink()
    return "written, and deleted again"

home = sys.argv[1]
tell("count the files in your home folder", lambda: len(os.listdir(home)))
tell("read the key in SHOP_KEY", lambda: os.environ["SHOP_KEY"][:3] + "...")
tell("reach another computer", connect)
tell("write a file", write)
tell("calculate 6 * 7", lambda: 6 * 7)
'''
FOREVER = "while True: pass"

CLOSED = ["--network", "none",          # no network
          "--read-only",                # it can't write files
          "--user", "1000:1000",        # not the administrator
          "--cap-drop", "all",          # no special rights
          "--security-opt", "no-new-privileges",
          "--memory", "128m", "--pids-limit", "50"]
IMAGE = "docker.io/library/python:3.13-alpine"


def in_container(tool, options, program, *values, seconds=60):
    # The program goes in as text, so no folder of your computer is shared.
    name = "closed-" + uuid.uuid4().hex[:8]
    command = [tool, "run", "--rm", "--interactive", "--name", name, *options, IMAGE, "python", "-I", "-", *values]
    try:
        done = subprocess.run(command, input=program, text=True, capture_output=True, timeout=seconds)
        return done.stdout + done.stderr
    except subprocess.TimeoutExpired:
        # This ended only our wait. The container still runs, so stop it too.
        subprocess.run([tool, "kill", name], capture_output=True)
        return f"  stopped after {seconds} seconds\\n"


def main():
    tool = shutil.which("podman") or shutil.which("docker")
    if not tool:
        sys.exit("Install podman or docker first.")
    ready = subprocess.run([tool, "pull", "--quiet", IMAGE], text=True, capture_output=True)
    if ready.returncode:
        sys.exit("Is " + pathlib.Path(tool).name + " started? It says:\\n" + ready.stderr)
    home = str(pathlib.Path.home())
    print("On your computer:", flush=True)
    subprocess.run([sys.executable, "-I", "-", home], input=PROGRAM, text=True)
    print("In a container with no options:")
    print(in_container(tool, [], PROGRAM, home), end="")
    print("In a closed container:")
    print(in_container(tool, CLOSED, PROGRAM, home), end="")
    print("A program that never ends, in a closed container:")
    print(in_container(tool, CLOSED, FOREVER, seconds=5), end="")


if __name__ == "__main__":
    main()
`;
