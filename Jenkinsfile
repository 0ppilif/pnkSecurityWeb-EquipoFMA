pipeline {
  agent any

  options {
    disableConcurrentBuilds()
    skipDefaultCheckout(true)
    buildDiscarder(logRotator(numToKeepStr: '5'))
  }

  environment {
    DEPLOY_HOST  = '172.31.24.152'
    DEPLOY_USER  = 'deploy'
    DB_HOST      = '127.0.0.1'
    DB_PORT      = '5432'
    DB_NAME      = 'pnksecurity'
    DB_USER      = 'pnk_app_user'
    DB_PASSWORD  = 'PnkApp2024!Secure'
    JWT_SECRET   = 'pnksecurity_test_secret_32_chars_min'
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
            sh 'VITE_API_URL="" npm run build'
            writeFile file: 'dist/version.txt', text: commit
          }
        }
      }
    }

    stage('Publicar') {
      steps {
        sshagent(credentials: ['pnk-front-ssh']) {
          sh '''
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
          echo "Despliegue verificado: ${commit}"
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
