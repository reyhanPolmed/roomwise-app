$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
$binPath = 'C:\Program Files\PostgreSQL\18\bin'
$dataPath = Join-Path $repoRoot '.scratch\postgres'
if (-not (Test-Path (Join-Path $dataPath 'PG_VERSION'))) {
    & (Join-Path $binPath 'initdb.exe') -D $dataPath -U roomwise --auth=trust --encoding=UTF8 --locale=C
    if ($LASTEXITCODE -ne 0) { throw 'Database initialization failed' }
}
& (Join-Path $binPath 'pg_isready.exe') -h 127.0.0.1 -p 55432
if ($LASTEXITCODE -ne 0) {
    Start-Process -FilePath (Join-Path $binPath 'postgres.exe') -ArgumentList '-D', $dataPath, '-p', '55432', '-h', '127.0.0.1' -WindowStyle Hidden -RedirectStandardOutput (Join-Path $repoRoot '.scratch\postgres-server.out.log') -RedirectStandardError (Join-Path $repoRoot '.scratch\postgres-server.err.log')
    Start-Sleep -Seconds 2
}
Write-Output 'Local PostgreSQL at 127.0.0.1:55432. Trust authentication is for this loopback-only development cluster.'
foreach ($databaseName in @('roomwise', 'roomwise_test')) {
    $exists = & (Join-Path $binPath 'psql.exe') -h 127.0.0.1 -p 55432 -U roomwise -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname = '$databaseName'"
    if ($LASTEXITCODE -ne 0) { throw 'Could not connect to the local database cluster' }
    if ($exists -ne '1') {
        & (Join-Path $binPath 'createdb.exe') -h 127.0.0.1 -p 55432 -U roomwise $databaseName
        if ($LASTEXITCODE -ne 0) { throw "Could not create $databaseName" }
    }
}

