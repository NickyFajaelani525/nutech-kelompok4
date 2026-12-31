# Stage 1: Docker CLI
FROM docker:cli AS docker-cli

# Stage 2: Jenkins
FROM jenkins/jenkins:lts

USER root

RUN groupadd -g 960 docker \
    && usermod -aG docker jenkins

# Install Ansible tools used by the deployment pipeline.
RUN apt-get update \
    && apt-get install --no-install-recommends -y ansible-core \
    && rm -rf /var/lib/apt/lists/*

# Copy Docker CLI dan Compose plugin dari stage sebelumnya
COPY --from=docker-cli /usr/local/bin/docker /usr/local/bin/docker
COPY --from=docker-cli /usr/local/libexec/docker/cli-plugins/docker-compose /usr/local/libexec/docker/cli-plugins/docker-compose

USER jenkins
