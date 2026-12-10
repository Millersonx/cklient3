/* Альфа Дизель — минимальный JS: валидация формы, обратный звонок, мягкое появление блоков */
(function () {
  'use strict';

  var form = document.getElementById('request-form');
  var status = document.getElementById('form-status');
  var callbackLink = document.getElementById('callback-link');

  document.getElementById('year').textContent = new Date().getFullYear();

  /* Обратный звонок: подставляем комментарий и переводим фокус на форму */
  if (callbackLink) {
    callbackLink.addEventListener('click', function (event) {
      event.preventDefault();
      var comment = document.getElementById('field-comment');
      var name = document.getElementById('field-name');
      if (comment && !comment.value.trim()) {
        comment.value = 'Прошу обратного звонка.';
      }
      if (name) {
        name.focus({ preventScroll: true });
        name.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
  }

  function setError(fieldName, message) {
    var input = form.querySelector('[name="' + fieldName + '"]');
    var slot = form.querySelector('[data-error-for="' + fieldName + '"]');
    if (input) input.classList.toggle('is-invalid', Boolean(message));
    if (slot) slot.textContent = message || '';
  }

  function validate() {
    var name = form.elements.name.value.trim();
    var phone = form.elements.phone.value.trim();
    var consent = form.elements.consent.checked;
    var digits = phone.replace(/\D/g, '');
    var ok = true;

    var nameError = name.length < 2 ? 'Укажите имя (минимум 2 символа).' : '';
    var phoneError = (digits.length < 10 || digits.length > 15)
      ? 'Укажите телефон: от 10 до 15 цифр.' : '';
    var consentError = consent ? '' : 'Подтвердите согласие на обработку данных.';

    setError('name', nameError);
    setError('phone', phoneError);
    setError('consent', consentError);

    if (nameError || phoneError || consentError) ok = false;
    return ok;
  }

  if (form && status) {
    ['name', 'phone', 'consent'].forEach(function (fieldName) {
      var input = form.querySelector('[name="' + fieldName + '"]');
      if (input) {
        input.addEventListener('input', function () { setError(fieldName, ''); });
        input.addEventListener('change', function () { setError(fieldName, ''); });
      }
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      status.className = 'form-status';
      status.textContent = '';

      if (!validate()) {
        status.classList.add('is-error');
        status.textContent = 'Проверьте выделенные поля.';
        return;
      }

      var button = form.querySelector('[type="submit"]');
      button.disabled = true;
      status.textContent = 'Отправляем заявку…';

      var payload = new FormData(form);
      payload.append('source', window.location.pathname);

      fetch('send.php', { method: 'POST', body: payload })
        .then(function (response) {
          if (!response.ok) throw new Error('HTTP ' + response.status);
          return response.json();
        })
        .then(function (data) {
          if (!data || !data.ok) throw new Error('Bad response');
          status.classList.add('is-success');
          status.textContent = 'Спасибо! Заявка отправлена — мы вам перезвоним.';
          form.reset();
        })
        .catch(function () {
          /* Без бэкенда заявка не теряется: предлагаем готовое сообщение в WhatsApp */
          var phone = form.elements.phone.value.replace(/\D/g, '');
          var name = form.elements.name.value.trim();
          var comment = form.elements.comment.value.trim();
          var text = 'Заявка с сайта Альфа Дизель%0AИмя: ' + encodeURIComponent(name) +
            '%0AТелефон: ' + encodeURIComponent(phone) +
            (comment ? '%0AКомментарий: ' + encodeURIComponent(comment) : '');
          var link = document.createElement('a');
          link.href = 'https://wa.me/' + phone + '?text=' + text;
          link.target = '_blank';
          link.rel = 'noopener';
          link.textContent = 'отправьте её в WhatsApp';
          status.classList.add('is-error');
          status.textContent = 'Не удалось отправить через сайт — ';
          status.appendChild(link);
          status.appendChild(document.createTextNode('. Или позвоните: +7 905 33 33 787.'));
        })
        .finally(function () { button.disabled = false; });
    });
  }
})();
