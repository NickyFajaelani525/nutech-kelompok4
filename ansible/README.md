# Ansible deployment baseline

This baseline deploys the exact frontend and backend image tag pushed by Jenkins.
The target hosts need Docker Engine, the Docker Compose plugin, and SSH access
for production. Staging can use a local inventory connection.

## One-time setup

1. `inventory/hosts.ini` defines the local staging host and production server
   (`157.15.125.124`). Jenkins supplies the production SSH username and key
   from its `production-ssh-key` credential.
2. `group_vars/all/config.yml` contains the registry and production defaults
   used by Jenkins and Ansible.
3. Create `group_vars/all/vault.yml` with `vault_registry_username`,
   `vault_registry_password`, and `vault_db_password`, then encrypt it:

   ```bash
   ansible-vault encrypt group_vars/all/vault.yml
   ```

Upload the encrypted file to Jenkins as the `ansible-vault-file` Secret file
credential and its password as the `ansible-vault-password` Secret text
credential. Keep the vault file out of Git.

## Local staging from the host

Run the staging playbook directly on the Docker host. Its local inventory then
writes Compose, SQL, and secret files under `$HOME/nutech-staging`, a path the
Docker Engine on that host can read. The playbook runs without `sudo` and uses
the current host user (UID/GID 1000 here). Staging has a separate Compose
project name and port 8082, so it does not replace the manually started app on
port 8081.

## Deploy

Run from the `ansible/` directory. Pass the same commit tag Jenkins pushed for
both images:

```bash
ansible-playbook deploy.yml --limit staging \
  --extra-vars "image_tag=COMMIT_SHA" --ask-vault-pass

ansible-playbook deploy.yml --limit production \
  --inventory inventory/hosts.ini \
  --extra-vars "image_tag=COMMIT_SHA" --ask-vault-pass
```

Jenkins should supply the vault password non-interactively using its protected
credentials. The playbook logs in to the registry, copies Compose and the SQL
bootstrap files, pulls the tagged images, and runs Compose with `--no-build`.
The Compose database volume remains on the target host between releases.
Production enables the `nginx-proxy` Compose profile, which publishes port 80
and forwards requests to the frontend service on the private Compose network.
Staging leaves that profile disabled and continues to use its configured port.
