// iam-ui NAS 流水线：master 推送 → node 容器构建 → 发布到 ci-iam-ui 容器。
// 构建在 Jenkins 容器内，docker CLI 调宿主机 dockerd，挂载路径需换算到宿主。

def currentBranch() {
  return (env.BRANCH_NAME ?: env.GIT_BRANCH ?: '').replaceFirst('^origin/', '')
}

pipeline {
  agent { label 'rootless' }
  options {
    timestamps()
    buildDiscarder(logRotator(numToKeepStr: '30'))
    timeout(time: 30, unit: 'MINUTES')
    disableConcurrentBuilds()
  }
  environment {
    APP             = 'iam-ui'
    NODE_IMAGE      = 'docker.1ms.run/library/node:22-alpine'
    VITE_SW_ENABLED = 'true'
  }
  stages {
    // 宿主 workspace 换算：Jenkins 容器内路径 /var/jenkins_home/... 与 host dockerd 不一致。
    // npm 认证与内网 CA 由 /opt/ci 下的只读文件挂入，凭据不入库。
    stage('Build') {
      steps {
        sh '''
          set -eu
          JENKINS_HOME_HOST=$(docker inspect -f '{{range .Mounts}}{{if eq .Destination "/var/jenkins_home"}}{{.Source}}{{end}}{{end}}' "$HOSTNAME")
          case "$WORKSPACE" in
            /var/jenkins_home/*)
              HOST_WORKSPACE=$(printf '%s' "$WORKSPACE" | sed "s#^/var/jenkins_home#${JENKINS_HOME_HOST}#")
              ;;
            *) HOST_WORKSPACE=$WORKSPACE ;;
          esac
          docker run --rm -v "$HOST_WORKSPACE:/app" -w /app \
            -v /opt/ci/npm/keystone.npmrc:/tmp/.npmrc:ro \
            -v /opt/ci/pki/localdev-ca-root.crt:/tmp/root-ca.crt:ro \
            -e NPM_CONFIG_USERCONFIG=/tmp/.npmrc \
            -e NODE_EXTRA_CA_CERTS=/tmp/root-ca.crt \
            -e VITE_SW_ENABLED="$VITE_SW_ENABLED" \
            "$NODE_IMAGE" \
            sh -c "npm ci --no-audit --no-fund && npm run build:pro"
        '''
      }
    }
    stage('Deploy stable') {
      when { expression { currentBranch() == 'master' } }
      steps {
        sh 'ci-deploy-ui stable "$APP" "$WORKSPACE/dist"'
      }
    }
  }
  post {
    unsuccessful {
      echo "构建失败: ${env.JOB_NAME} #${env.BUILD_NUMBER}"
    }
  }
}
