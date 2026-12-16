#!/usr/bin/env python3
"""Write the host env files from SSM. Secrets stay out of the command line."""

from __future__ import annotations

import json
import os
import stat
import subprocess
from pathlib import Path

ROOT = Path('/opt/nortly')
PREFIX = '/nortly-vestibular'


def aws(*args: str) -> str:
    region = (ROOT / 'region').read_text(encoding='utf-8').strip()
    result = subprocess.run(
        ['aws', '--region', region, *args],
        check=True,
        capture_output=True,
        text=True,
    )
    return result.stdout.strip()


def param(name: str, decrypt: bool = False) -> str:
    command = [
        'ssm',
        'get-parameter',
        '--name',
        name,
        '--query',
        'Parameter.Value',
        '--output',
        'text',
    ]
    if decrypt:
        command.append('--with-decryption')
    return aws(*command)


def param_optional(name: str, decrypt: bool = False) -> str:
    try:
        return param(name, decrypt)
    except subprocess.CalledProcessError:
        return ''


def parse_overrides(text: str) -> dict[str, str]:
    values: dict[str, str] = {}
    for raw in text.splitlines():
        line = raw.strip()
        if not line or line.startswith('#') or '=' not in line:
            continue
        key, value = line.split('=', 1)
        key = key.strip()
        if key:
            values[key] = value.strip()
    return values


def write_env(path: Path, values: dict[str, str]) -> None:
    path.write_text(''.join(f'{key}={value}\n' for key, value in values.items()), encoding='utf-8')
    path.chmod(stat.S_IRUSR | stat.S_IWUSR)


def main() -> None:
    image = os.environ['API_IMAGE']
    secrets = json.loads(param(f'{PREFIX}/api/secrets', decrypt=True))
    api_host = param(f'{PREFIX}/config/api-host')
    app_url = 'https://nortly.com.br'
    cors = param(f'{PREFIX}/config/cors-origins')
    for origin in ('https://nortly.com.br', 'https://www.nortly.com.br'):
        if origin not in [item.strip() for item in cors.split(',')]:
            cors = f'{cors},{origin}' if cors else origin
    region = param(f'{PREFIX}/config/aws-region')
    password = secrets['postgresPassword']
    env = {
        'NODE_ENV': 'production',
        'PORT': '3333',
        'DATABASE_URL': f'postgres://nortly:{password}@postgres:5432/nortly?sslmode=disable',
        'JWT_SECRET': secrets['jwtSecret'],
        'AUTH_COOKIE_SECURE': 'true',
        'AUTH_REFRESH_COOKIE_PATH': '/auth',
        'TRUSTED_PROXY_HOPS': '1',
        'CORS_ORIGIN': cors,
        'APP_URL': app_url,
        'ADMIN_URL': app_url,
        'ADMIN_ORIGINS': app_url,
        'ADMIN_COOKIE_PATH': '/admin',
        'ADMIN_MFA_ENCRYPTION_KEY': secrets['mfaKey'],
        'LOG_LEVEL': 'info',
        'S3_ENDPOINT': 'http://minio:9000',
        'S3_REGION': region,
        'S3_BUCKET': 'nortly',
        'S3_ACCESS_KEY_ID': 'nortly',
        'S3_SECRET_ACCESS_KEY': secrets['minioRootPassword'],
        'S3_FORCE_PATH_STYLE': 'true',
        'STORAGE_PUBLIC_URL': f'https://{api_host}/files/nortly',
        'JOBS_ENABLED': 'true',
        'RATE_LIMIT_ENABLED': 'true',
        'RESUME_ANALYZER': 'heuristic',
        'BEDROCK_REGION': region,
    }
    env.update(parse_overrides(param_optional(f'{PREFIX}/api/overrides', decrypt=True)))
    write_env(ROOT / 'api.env', env)
    write_env(
        ROOT / 'postgres.env',
        {
            'POSTGRES_USER': 'nortly',
            'POSTGRES_PASSWORD': password,
            'POSTGRES_DB': 'nortly',
        },
    )
    write_env(
        ROOT / 'minio.env',
        {
            'MINIO_ROOT_USER': 'nortly',
            'MINIO_ROOT_PASSWORD': secrets['minioRootPassword'],
        },
    )
    write_env(ROOT / '.env', {'API_IMAGE': image, 'API_HOST': api_host})


if __name__ == '__main__':
    main()
