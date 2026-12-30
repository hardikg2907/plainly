# Stands between client and server, and writes each line down: > to the server, < from the server.
import subprocess
import sys
import threading

log = open(sys.argv[1], "w", encoding="utf-8")
server = subprocess.Popen(sys.argv[2:], stdin=subprocess.PIPE, stdout=subprocess.PIPE)


def pump(source, target, mark):
    for line in source:
        log.write(f"{mark} {line.decode()}")
        log.flush()
        target.write(line)
        target.flush()
    target.close()


back = threading.Thread(target=pump, args=(server.stdout, sys.stdout.buffer, "<"))
back.start()
pump(sys.stdin.buffer, server.stdin, ">")
server.wait()
back.join()
