module.exports = {
  default: {
    paths: ['features/F1_disciplinary_action.feature'],
    require: ['features/step_definitions/**/*.js', 'features/support/**/*.js'],
    format: ['progress-bar', 'json:cucumber-report.json', 'html:cucumber-report.html'],
    formatOptions: { snippetInterface: 'async-await' },
    parallel: 1,
    retry: 0,
    strict: true,
    timeout: 60000
  }
};
