<template>
  <Teleport to="body">
    <Transition name="disclaimer-fade">
      <div v-if="visible" class="disclaimer-mask" @click.self="close">
        <div class="disclaimer-modal">
          <div class="disclaimer-header">
            <h2>免责声明与服务条款</h2>
            <button type="button" class="disclaimer-close" @click="close">&times;</button>
          </div>
          <div class="disclaimer-body">
            <div class="disclaimer-content">
              <p>欢迎您访问并使用本网站（以下简称「本平台」）。在使用本平台提供的测算、分析及相关服务前，请您务必仔细阅读并透彻理解本免责声明。您一旦点击支付或开始使用本平台服务，即表示您完全认可并同意接受本声明的全部内容。</p>

              <h3>1. 服务性质与定位</h3>
              <p>本平台提供的所有排盘、测算、运势分析等内容，均基于中国传统国学文化（如《易经》、紫微斗数等）的数据模型、历史文献及心理学特征生成。本平台服务仅供国学文化研究、心理测试与个人娱乐参考，绝非现代科学意义上的绝对精准预测，也绝不含任何封建迷信色彩。</p>

              <h3>2. 不构成任何专业决策建议</h3>
              <p>本平台提供的任何文字、图表或分析结果，绝对不构成任何形式的医疗、法律、财务、投资、婚姻、职业规划等专业意见。用户在面临人生重大决策时，应结合实际情况并寻求相关领域的专业人士（如医生、律师、理财顾问等）的帮助。因轻信或过度依赖本平台结果而导致的任何直接或间接的财产损失、精神损害或其他后果，本平台及运营团队概不负责，亦不承担任何法律责任。</p>

              <h3>3. 坚决抵制违规与迷信服务</h3>
              <p>本平台严格遵守国家相关法律法规，倡导科学理性的价值观，不提供任何形式的「改运」、「破太岁」、「消灾」、「做法事」等违规及封建迷信服务。请用户保持理性，切勿迷信，谨防各类网络诈骗。</p>

              <h3>4. 虚拟商品退款政策</h3>
              <p>本平台提供的付费测算报告及相关服务属于网络虚拟商品。由于虚拟产品/数字化服务的特殊性（具有可复制性且一经生成即视为已履约），用户一旦支付成功并获取服务结果，概不接受任何理由的退款申请。请您在支付前充分评估自身需求并谨慎操作。</p>

              <h3>5. 未成年人保护与用户责任</h3>
              <p>本平台服务默认仅面向具备完全民事行为能力的人（即年满18周岁的成年人）提供。未成年人请在法定监护人的明示同意、陪同与指导下使用本服务。若由此产生的支付行为或后果，本平台视作已获得监护人充分授权。</p>

              <h3>6. 隐私保护与系统风险</h3>
              <p>本平台承诺对用户提交的基础排盘信息严格保密，不作二次倒卖。但因不可抗力、黑客攻击、计算机病毒入侵、基础电信部门网络故障等非本平台主观故意的原因，导致的服务中断或数据异常，本平台在法律允许的范围内免责。</p>

              <div class="disclaimer-footer">
                <p>Last Updated: June 12, 2026</p>
                <p>如有任何疑问，请联系本站管理员。</p>
              </div>
            </div>
          </div>
          <div class="disclaimer-actions">
            <button type="button" class="disclaimer-btn" @click="close">我已阅读并同意</button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref } from 'vue'

const visible = ref(false)

const open = () => {
  visible.value = true
  document.body.style.overflow = 'hidden'
}

const close = () => {
  visible.value = false
  document.body.style.overflow = ''
}

defineExpose({ open, close })
</script>

<style scoped>
.disclaimer-mask {
  position: fixed;
  inset: 0;
  z-index: 20000;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.disclaimer-modal {
  width: 100%;
  max-width: 680px;
  max-height: 85vh;
  background: #fff;
  border-radius: 20px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 24px 48px rgba(0, 0, 0, 0.2);
}

.disclaimer-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 24px 16px;
  border-bottom: 1px solid #e8e8e8;
}

.disclaimer-header h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
  color: #1a1a1a;
}

.disclaimer-close {
  width: 32px;
  height: 32px;
  border: none;
  background: transparent;
  font-size: 24px;
  color: #666;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  transition: all 0.2s;
}

.disclaimer-close:hover {
  background: #f5f5f5;
  color: #333;
}

.disclaimer-body {
  flex: 1;
  overflow-y: auto;
  padding: 20px 24px;
  -webkit-overflow-scrolling: touch;
}

.disclaimer-content h3 {
  margin: 24px 0 12px;
  font-size: 16px;
  font-weight: 700;
  color: #2b433a;
}

.disclaimer-content h3:first-child {
  margin-top: 0;
}

.disclaimer-content p {
  margin: 0 0 12px;
  font-size: 14px;
  line-height: 1.8;
  color: #555;
}

.disclaimer-footer {
  margin-top: 24px;
  padding-top: 16px;
  border-top: 1px solid #e8e8e8;
}

.disclaimer-footer p {
  margin: 0 0 8px;
  font-size: 13px;
  color: #888;
}

.disclaimer-actions {
  padding: 16px 24px 20px;
  border-top: 1px solid #e8e8e8;
  text-align: center;
}

.disclaimer-btn {
  min-width: 160px;
  height: 44px;
  border: none;
  border-radius: 12px;
  background: linear-gradient(135deg, #5f9f8f, #d2b977);
  color: #fff;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.disclaimer-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 8px 20px rgba(95, 159, 143, 0.3);
}

/* 动画 */
.disclaimer-fade-enter-active {
  transition: opacity 0.3s ease;
}
.disclaimer-fade-enter-active .disclaimer-modal {
  transition: transform 0.3s cubic-bezier(0.32, 0.72, 0, 1);
}
.disclaimer-fade-leave-active {
  transition: opacity 0.2s ease;
}
.disclaimer-fade-leave-active .disclaimer-modal {
  transition: transform 0.2s ease;
}
.disclaimer-fade-enter-from {
  opacity: 0;
}
.disclaimer-fade-enter-from .disclaimer-modal {
  transform: translateY(20px);
}
.disclaimer-fade-leave-to {
  opacity: 0;
}
.disclaimer-fade-leave-to .disclaimer-modal {
  transform: translateY(20px);
}

@media (max-width: 768px) {
  .disclaimer-modal {
    max-width: 100%;
    max-height: 90vh;
    border-radius: 16px 16px 0 0;
    margin-top: auto;
  }

  .disclaimer-mask {
    align-items: flex-end;
    padding: 0;
  }

  .disclaimer-header {
    padding: 16px 20px 12px;
  }

  .disclaimer-header h2 {
    font-size: 18px;
  }

  .disclaimer-body {
    padding: 16px 20px;
  }

  .disclaimer-content p {
    font-size: 13px;
  }

  .disclaimer-actions {
    padding: 12px 20px 16px;
  }
}
</style>
