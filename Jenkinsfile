pipeline {
  agent any

  options {
    disableConcurrentBuilds()
    skipDefaultCheckout(true)
    buildDiscarder(logRotator(numToKeepStr: '5'))
  }

  environment {
    DEPLOY_HOST  = 'IP_PRIVADA_FRONT'
    DEPLOY_USER  = 'deploy'
    VITE_API_URL = 'http://IP_PRIVADA_O_PUBLICA_BACK:3000'
    NODE_OPTIONS = '--max-old-space-size=384'
  }

  stages {

    stage('Obtener codigo') {
      steps {
        checkout scm
      }
    }

    stage('Instalar') {
      steps {
        dir('backend')  { sh 'npm ci' }
        dir('frontend') { sh 'npm ci' }
      }
    }

    stage('Probar') {
      steps {
        dir('backend')  { sh 'npm test' }
        dir('frontend') { sh 'npm test' }
      }
    }

    stage('Construir') {
      steps {
        script {
          def commit = sh(script: 'git rev-parse HEAD', returnStdout: true).trim()
          dir('frontend') {
            sh "VITE_API_URL=${VITE_API_URL} npm run build"
            writeFile file: 'dist/version.txt', text: commit
          }
        }
      }
    }

    stage('Publicar') {
      steps {
        sshagent(credentials: ['pnk-front-ssh']) {
          sh '''
            mkdir -p ~/.ssh
            ssh-keyscan -H ${DEPLOY_HOST} >> ~/.ssh/known_hosts
            rsync -r --delete --chmod=D755,F644 \
              -e "ssh -o StrictHostKeyChecking=yes" \
              frontend/dist/ \
              "${DEPLOY_USER}@${DEPLOY_HOST}:/var/www/pnksecurity/"
          '''
        }
      }
    }

    stage('Comprobar') {
      steps {
        script {
          def commit = sh(script: 'git rev-parse HEAD', returnStdout: true).trim()

          sh "curl -sf --retry 3 --retry-delay 3 http://${DEPLOY_HOST}/ -o /dev/null"

          def remoteVersion = sh(
            script: "curl -sf http://${DEPLOY_HOST}/version.txt",
            returnStdout: true
          ).trim()

          if (remoteVersion != commit) {
            error("Versión desplegada '${remoteVersion}' no coincide con commit '${commit}'")
          }
          echo "✔ Despliegue verificado: ${commit}"
        }
      }
    }
  }

  post {
    failure {
      echo "Pipeline fallido en la etapa: ${env.STAGE_NAME}"
    }
    success {
      echo "Despliegue completado exitosamente."
    }
  }
}
