#!/bin/sh
set -eu
SOLUTION_DIR="$1"
cd "$(dirname "$0")"
CHECK_DIR="$PWD"
command -v dotnet >/dev/null 2>&1 || { echo "Le SDK .NET (8 ou plus) est nécessaire pour lancer les tests (ou lance Docker)." >&2; exit 1; }
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
export DOTNET_CLI_TELEMETRY_OPTOUT=1 DOTNET_NOLOGO=1 DOTNET_SKIP_FIRST_TIME_EXPERIENCE=1 DOTNET_GENERATE_ASPNET_CERTIFICATE=false
export MSBUILDDISABLENODEREUSE=1 DOTNET_CLI_UI_LANGUAGE=en NUGET_PACKAGES="$WORK/nuget"

# Only Planning.cs is taken from the participant; Livraison.cs is ours.
if [ ! -f "$SOLUTION_DIR/Planning.cs" ]; then
  echo "✖ Planning.cs compile"; echo "  fichier Planning.cs introuvable"
  printf 'ℹ tests 1\nℹ pass 0\nℹ fail 1\nℹ skipped 0\n'; exit 1
fi
mkdir "$WORK/verif"
cp "$SOLUTION_DIR/Planning.cs" "$CHECK_DIR/Checker.cs" "$CHECK_DIR/Livraison.cs" "$WORK/verif/"
version="$(dotnet --version | cut -d. -f1)"
cat > "$WORK/verif/verif.csproj" <<EOF
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>Exe</OutputType>
    <TargetFramework>net$version.0</TargetFramework>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
    <InvariantGlobalization>true</InvariantGlobalization>
    <TreatWarningsAsErrors>false</TreatWarningsAsErrors>
    <UseAppHost>false</UseAppHost>
    <NuGetAudit>false</NuGetAudit>
  </PropertyGroup>
</Project>
EOF
cd "$WORK/verif"
if ! dotnet build -v q --disable-build-servers -p:UseSharedCompilation=false -clp:NoSummary -o "$WORK/out" > "$WORK/build.txt" 2>&1; then
  echo "✖ Planning.cs compile"
  { grep -E 'error' "$WORK/build.txt" || tail -10 "$WORK/build.txt"; } | sed -E 's#^.*/verif/##; s# \[[^]]*\]$##' | sort -u | head -12 | sed 's/^/  /'
  echo "  (une erreur dans Checker.cs veut dire qu'une méthode n'a pas la signature du README)"
  printf 'ℹ tests 1\nℹ pass 0\nℹ fail 1\nℹ skipped 0\n'; exit 1
fi
dotnet "$WORK/out/verif.dll"
