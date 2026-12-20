"""Build the offline variant using JDK 17, Android SDK 35 and an existing dist/."""
import argparse
import hashlib
import os
import pathlib
import shutil
import subprocess
import tempfile
import zipfile

Path = pathlib.Path
here = Path(__file__).resolve().parent
root = here.parent
parser = argparse.ArgumentParser()
parser.add_argument("--out", type=Path, default=root / "release-apk" / "SkyIslands-1.2.0.apk")
parser.add_argument("--keystore", type=Path, required=True)
parser.add_argument("--alias", default="skyislands")
args = parser.parse_args()
sdk = Path(os.environ["ANDROID_HOME"])
java = Path(os.environ["JAVA_HOME"]) / "bin"
tools = sdk / "build-tools" / "35.0.0"
platform = sdk / "platforms" / "android-35" / "android.jar"
dist = root / "dist"
assert (dist / "index.html").exists(), "Run npm run build first"
assert args.keystore.is_file() and os.environ.get("SKY_STORE_PASSWORD"), "Missing keystore or password"
out = args.out.resolve()
out.parent.mkdir(parents=True, exist_ok=True)

def run(*cmd):
    subprocess.run([str(c) for c in cmd], check=True, cwd=root)

with tempfile.TemporaryDirectory(dir=out.parent) as scratch:
    tmp = Path(scratch)
    classes = tmp / "classes"
    classes.mkdir()
    compiled = tmp / "res.zip"
    unsigned = tmp / "game.apk"
    aligned = tmp / "aligned.apk"
    signed = tmp / "signed.apk"
    run(tools / "aapt2", "compile", "--dir", here / "res", "-o", compiled)
    run(tools / "aapt2", "link", "-I", platform, "--manifest", here / "AndroidManifest.xml",
        "-A", dist, "-o", unsigned, compiled)
    run(java / "javac", "-encoding", "UTF-8", "-source", "8", "-target", "8",
        "-bootclasspath", os.pathsep.join(map(str, (platform, tools / "core-lambda-stubs.jar"))),
        "-g:none", "-d", classes, here / "MainActivity.java")
    run(java / "java", "-cp", tools / "lib/d8.jar", "com.android.tools.r8.D8", "--release",
        "--lib", platform, "--min-api", "26", "--output", tmp, *classes.rglob("*.class"))
    # Normalize ZIP local headers and preserve the uncompressed resources table.
    archive = tmp / "bundle.apk"
    with zipfile.ZipFile(unsigned) as src, zipfile.ZipFile(archive, "w") as z:
        for item in src.infolist():
            z.writestr(item.filename, src.read(item), compress_type=item.compress_type)
        z.write(tmp / "classes.dex", "classes.dex", compress_type=zipfile.ZIP_DEFLATED)
        for lib, notice in (("three", "LICENSE"), ("vite", "LICENSE.md")):
            z.write(root / "node_modules" / lib / notice, f"assets/licenses/{lib}.txt",
                    compress_type=zipfile.ZIP_DEFLATED)
    run(tools / "zipalign", "-f", "4", archive, aligned)
    signer = [java / "java", "-jar", tools / "lib/apksigner.jar"]
    run(*signer, "sign", "--ks", args.keystore.resolve(), "--ks-key-alias", args.alias,
        "--ks-pass", "env:SKY_STORE_PASSWORD", "--key-pass", "env:SKY_STORE_PASSWORD",
        "--v4-signing-enabled", "false", "--out", signed, aligned)
    run(*signer, "verify", "--verbose", "--print-certs", signed)
    run(*signer, "verify", "--min-sdk-version", "23", "--verbose", signed)
    run(tools / "zipalign", "-c", "4", signed)
    run(tools / "aapt", "dump", "badging", signed)
    with zipfile.ZipFile(signed) as z:
        assert z.testzip() is None
        assert len(z.namelist()) == len(set(z.namelist()))
        for f in dist.rglob("*"):
            if f.is_file():
                assert z.read("assets/" + f.relative_to(dist).as_posix()) == f.read_bytes()
        assert z.read("classes.dex").startswith(b"dex\n")
        assert not any(k.endswith((".jks", ".p12", ".keystore", ".map")) for k in z.namelist())
    shutil.copyfile(signed, out)
print("Verified assets, archive, alignment and signatures")
print(out.name, out.stat().st_size, "bytes", hashlib.sha256(out.read_bytes()).hexdigest())
