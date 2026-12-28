pipeline {
  agent any

  options {
    // The workspace must be cleaned before SCM checkout.
    skipDefaultCheckout(true)
  }

  parameters {
    string(
      name: 'REGISTRY_HOST',
      defaultValue: 'registry.example.com',
      description: 'Docker registry host, for example docker.io'
    )
    string(
      name: 'IMAGE_NAMESPACE',
      defaultValue: 'nutech',
      description: 'Registry namespace or Docker Hub username/organization'
    )
  }

  stages {
    stage('Clean workspace') {
      steps {
        cleanWs()
      }
    }

    stage('Checkout SCM') {
      steps {
        checkout scm
        script {
          env.IMAGE_TAG = sh(
            script: 'git rev-parse --short=12 HEAD',
            returnStdout: true
          ).trim()
          echo "Building image tag ${env.IMAGE_TAG}"
        }
      }
    }

    stage('Build images backend') {
      steps {
        script {
          env.BACKEND_IMAGE = "${params.REGISTRY_HOST}/${params.IMAGE_NAMESPACE}/backend:${env.IMAGE_TAG}"
          sh 'docker build --pull --tag "$BACKEND_IMAGE" --file backend/Dockerfile backend'
        }
      }
    }

    stage('Build images frontend') {
      steps {
        script {
          env.FRONTEND_IMAGE = "${params.REGISTRY_HOST}/${params.IMAGE_NAMESPACE}/frontend:${env.IMAGE_TAG}"
          sh 'docker build --pull --tag "$FRONTEND_IMAGE" --file frontend/Dockerfile frontend'
        }
      }
    }

    stage('Unit Test coverage (>70%)') {
      steps {
        dir('backend') {
          sh 'npm install --no-package-lock --no-audit --no-fund'
          // Jest's configured global coverageThreshold fails this stage below 70%.
          sh 'npm run test:coverage'
        }
      }
    }
  }
}
