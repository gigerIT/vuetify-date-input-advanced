# Changelog

## [3.7.3](https://github.com/gigerIT/vuetify-date-input-advanced/compare/v3.7.2...v3.7.3) (2027-01-02)


### Bug Fixes

* **picker:** keep the desktop width when the weekdays have a gap ([c7bb7ce](https://github.com/gigerIT/vuetify-date-input-advanced/commit/c7bb7cea69aee91f58a608966944b148c42ed4e4))
* **picker:** keep the desktop width when the weekdays have a gap ([3557da2](https://github.com/gigerIT/vuetify-date-input-advanced/commit/3557da2243b38da20aa2a05166702c23ca34151b))
* **picker:** let the fullscreen month list come to rest on tall screens ([5fe1439](https://github.com/gigerIT/vuetify-date-input-advanced/commit/5fe1439f00bbd51c72b183ec9acedc9340108328))
* **picker:** let the fullscreen month list come to rest on tall screens ([cb8a61d](https://github.com/gigerIT/vuetify-date-input-advanced/commit/cb8a61d149c7d449ad5e642e7a909065c89a429e))

## [3.7.2](https://github.com/gigerIT/vuetify-date-input-advanced/compare/v3.7.1...v3.7.2) (2027-01-01)


### Bug Fixes

* **picker:** keep days round when an app hides the weekdays ([35c61fa](https://github.com/gigerIT/vuetify-date-input-advanced/commit/35c61fa5e8343e2ff679a408214b8312c5b808d3))
* **picker:** keep days round when only their cells change size ([ffe80ed](https://github.com/gigerIT/vuetify-date-input-advanced/commit/ffe80eddb276658e0b72f74bc35806ca0dad0bd2))
* **picker:** keep every day visible on desktop and slide by one month ([f89cf8c](https://github.com/gigerIT/vuetify-date-input-advanced/commit/f89cf8cc327806ed48693f54a3d7f02728858ef7))
* **picker:** keep presets beside the month until its days would shrink ([71854da](https://github.com/gigerIT/vuetify-date-input-advanced/commit/71854dace9f22b160bee91255a588fb7c09ac217))
* **picker:** let app classes override the desktop layout again ([5940dbb](https://github.com/gigerIT/vuetify-date-input-advanced/commit/5940dbbccaa50d0bd43d09860dca58644dc9a6a3))
* **picker:** let each month keep its own days round ([38b57fa](https://github.com/gigerIT/vuetify-date-input-advanced/commit/38b57fab4c9334132604358c7dd2575777d1df8e))
* **picker:** shrink desktop cells a little before months wrap ([125d440](https://github.com/gigerIT/vuetify-date-input-advanced/commit/125d4400d79030a51b66eeb3c241a4efbcd45e65))
* **picker:** size shrunken days without a strut in every day ([86799e3](https://github.com/gigerIT/vuetify-date-input-advanced/commit/86799e314a071b28e7be0c7de075b87f11af5350))
* **picker:** slide by one month with several visible months and follow RTL ([05d9412](https://github.com/gigerIT/vuetify-date-input-advanced/commit/05d94126eac2dd7d31a758a4321e17e499945c00))
* **picker:** slide the whole track for jumps of more than one month ([7edf90f](https://github.com/gigerIT/vuetify-date-input-advanced/commit/7edf90ffc947a032104a322988c333ac400a12e6))
* **picker:** wrap presets and months on desktop instead of clipping days ([2c40c35](https://github.com/gigerIT/vuetify-date-input-advanced/commit/2c40c35269313f51592dcea3ef98f97d3f9b76ed))

## [3.7.1](https://github.com/gigerIT/vuetify-date-input-advanced/compare/v3.7.0...v3.7.1) (2026-12-31)


### Bug Fixes

* **picker:** apply density to the calendar ([03523d8](https://github.com/gigerIT/vuetify-date-input-advanced/commit/03523d8abac8370f0de9cee0ba1ec2d5047aadde)), refs [#53](https://github.com/gigerIT/vuetify-date-input-advanced/issues/53)
* **picker:** density, nested themes and narrow cells on phones ([5c0ee24](https://github.com/gigerIT/vuetify-date-input-advanced/commit/5c0ee24bab8cabe7531a8eba29c2d8cddfa026bb))
* **picker:** follow a nested theme in the picker colors ([8ff18f9](https://github.com/gigerIT/vuetify-date-input-advanced/commit/8ff18f98f7097d8baa2e8ac24b7f8a185359d44f)), refs [#54](https://github.com/gigerIT/vuetify-date-input-advanced/issues/54)
* **picker:** keep days inside the rows of a denser calendar ([b3bd50f](https://github.com/gigerIT/vuetify-date-input-advanced/commit/b3bd50f604961af153d9efc58915fb49ebb1e741))
* **picker:** keep the range strip and days inside narrow cells on phones ([1c82709](https://github.com/gigerIT/vuetify-date-input-advanced/commit/1c827093fe00278803641b877741ba077baad59b)), refs [#57](https://github.com/gigerIT/vuetify-date-input-advanced/issues/57)
* **picker:** keep the selected text color with an overridden accent ([69a2354](https://github.com/gigerIT/vuetify-date-input-advanced/commit/69a23541638b1a0725c16137b0c6b282902ebf90))
* **picker:** keep the size of days wrapped by a day slot ([b7f6a26](https://github.com/gigerIT/vuetify-date-input-advanced/commit/b7f6a2624493f032123c341705486313a5a11e35))
* **picker:** let app rules for days win on stacked pickers ([785be9f](https://github.com/gigerIT/vuetify-date-input-advanced/commit/785be9f1e86b16faab0463800fbbe042584882ac))

## [3.7.0](https://github.com/gigerIT/vuetify-date-input-advanced/compare/v3.6.2...v3.7.0) (2026-12-30)


### Features

* **input:** add a toolbar with title and close button to the fullscreen dialog ([96d4aea](https://github.com/gigerIT/vuetify-date-input-advanced/commit/96d4aea003c52bd51362a04b8c253a6516a9943e))
* **input:** show two months side by side in the fullscreen dialog on tablets ([691a3e5](https://github.com/gigerIT/vuetify-date-input-advanced/commit/691a3e537ae7c0c3d17bf88320cc6c93b9ca8a12))
* **picker:** fit the desktop preset list to the calendar and separate the title; `$advanced-date-picker-preset-active-bg` now defaults to transparent and `$advanced-date-picker-title-presets-padding-top` to 12px ([3027ce9](https://github.com/gigerIT/vuetify-date-input-advanced/commit/3027ce9fdaf822460fef5e00f96ba8e1c656db7c))
* **picker:** show presets on phones as a scrollable row of chips; CSS and tests that target preset list items there must target `.v-chip` ([c0738ab](https://github.com/gigerIT/vuetify-date-input-advanced/commit/c0738ab0a30ee968b894b5171b40da931eb04133))
* refine the look of the picker and input on phones, tablets and desktop ([8450e05](https://github.com/gigerIT/vuetify-date-input-advanced/commit/8450e05728bc8cfa0a84a5a039c7ed863d3d4cd2))


### Bug Fixes

* **input:** open the mobile month list on the right month, without a focus ring after a tap ([3289921](https://github.com/gigerIT/vuetify-date-input-advanced/commit/3289921896da14a3be068017bfbc5d8f6661eca3))
* **input:** show the range input as one field, including its error state, messages and all variants ([d102f8a](https://github.com/gigerIT/vuetify-date-input-advanced/commit/d102f8a95ec08d782ebc85e2496fd74b05b4309a))
* **picker:** close the range strip round like VDatePicker and fit days on small phones; `$advanced-date-picker-weekday-gap` now defaults to 0 ([4366d4d](https://github.com/gigerIT/vuetify-date-input-advanced/commit/4366d4d112312d4b1ec8bdf6c8b72ab515aef432))
* **picker:** keep the dates of a readonly picker readable and fade the range of a disabled one ([f68bcb9](https://github.com/gigerIT/vuetify-date-input-advanced/commit/f68bcb9eb2c39525cecfbfdffbd5217dbed48307))
* **picker:** make weekday letters readable and keyboard focus on days visible; `$advanced-date-picker-week-label-color` now defaults to medium emphasis ([e51fa21](https://github.com/gigerIT/vuetify-date-input-advanced/commit/e51fa21cf1f47f391d9641c25e1c4575cc25fa67))

## [3.6.2](https://github.com/gigerIT/vuetify-date-input-advanced/compare/v3.6.1...v3.6.2) (2026-12-27)


### Bug Fixes

* license the package under MIT ([77b5745](https://github.com/gigerIT/vuetify-date-input-advanced/commit/77b5745f6b23714ee3636d0417864f7dcaa93b34))
* license the package under MIT ([002f19c](https://github.com/gigerIT/vuetify-date-input-advanced/commit/002f19ce6dc27c09b4c84effc56027cc13da6cd1))

## [3.6.1](https://github.com/gigerIT/vuetify-date-input-advanced/compare/v3.6.0...v3.6.1) (2026-12-27)


### Bug Fixes

* publish with a Node.js version the tests support ([14d44d2](https://github.com/gigerIT/vuetify-date-input-advanced/commit/14d44d2dcccbf950366322d14903766d2b98a4b3))
* publish with a Node.js version the tests support ([8d8ff4b](https://github.com/gigerIT/vuetify-date-input-advanced/commit/8d8ff4baa0d19bb62f93144e2b5db737825fb375))

## [3.6.0](https://github.com/gigerIT/vuetify-date-input-advanced/compare/v3.5.2...v3.6.0) (2026-12-27)


### Features

* **picker:** add header slot above the calendar ([f97996c](https://github.com/gigerIT/vuetify-date-input-advanced/commit/f97996c77065f6bf9de1d168cd408f18964fa65b))
* **picker:** add header slot above the calendar ([5017ebf](https://github.com/gigerIT/vuetify-date-input-advanced/commit/5017ebfb29af66c8aac3b03d638428fc14a4ec03)), refs [#43](https://github.com/gigerIT/vuetify-date-input-advanced/issues/43)

## [3.5.2](https://github.com/gigerIT/vuetify-date-input-advanced/compare/v3.5.1...v3.5.2) (2026-10-07)


### Bug Fixes

* **picker:** remove earlier-date search section ([040aa4b](https://github.com/gigerIT/vuetify-date-input-advanced/commit/040aa4bb8a1acb6b0e187ec73b688cdab1ac917c))

## [3.5.1](https://github.com/gigerIT/vuetify-date-input-advanced/compare/v3.5.0...v3.5.1) (2026-10-07)


### Bug Fixes

* **picker:** navigate across unavailable months ([d5cb669](https://github.com/gigerIT/vuetify-date-input-advanced/commit/d5cb669073d469c4c84db0358741bd71da373f98))

## [3.5.0](https://github.com/gigerIT/vuetify-date-input-advanced/compare/v3.4.1...v3.5.0) (2026-04-23)


### Features

* **presets:** implement built-in rolling presets ending on yesterday ([b1ec505](https://github.com/gigerIT/vuetify-date-input-advanced/commit/b1ec5059241663ff04b2b9f0930196c439bec40a))
* **VAdvancedDateInput, VAdvancedDatePicker:** variant prop for inline mode ([32d5b88](https://github.com/gigerIT/vuetify-date-input-advanced/commit/32d5b881a0cdedb4fcf6ee760eea2417e78ab86b))

## [3.4.1](https://github.com/gigerIT/vuetify-date-input-advanced/compare/v3.4.0...v3.4.1) (2026-04-22)


### Bug Fixes

* **VAdvancedDateInput:** prevent menu opening when disabled ([7127b7c](https://github.com/gigerIT/vuetify-date-input-advanced/commit/7127b7c048d6ced424d4edc8fc7a285103b6f856))

## [3.4.0](https://github.com/gigerIT/vuetify-date-input-advanced/compare/v3.3.1...v3.4.0) (2026-04-21)


### Features

* **playground:** implement form validation for date inputs with error handling ([4a7e5d7](https://github.com/gigerIT/vuetify-date-input-advanced/commit/4a7e5d75bb6138d1b134ea0a9b83acd6d9522019))


### Bug Fixes

* **date-picker:** enhance mobile date picker behavior and add tests for availability changes ([e03d1af](https://github.com/gigerIT/vuetify-date-input-advanced/commit/e03d1afcae8ea31ab2e6a4d1585cb80a2bfc33d1))
* **picker:** keep end date month visible on open ([cdc49e4](https://github.com/gigerIT/vuetify-date-input-advanced/commit/cdc49e49028f45becdecc1df0c9e6d9237ee9ebf))

## [3.3.1](https://github.com/gigerIT/vuetify-date-input-advanced/compare/v3.3.0...v3.3.1) (2026-04-21)


### Bug Fixes

* enhance advanced date picker interaction and styling ([0763389](https://github.com/gigerIT/vuetify-date-input-advanced/commit/0763389f1dee25a4e7588a0ddf626015f9744e46))
* **range:** respect end constraints after start replacement ([da87b17](https://github.com/gigerIT/vuetify-date-input-advanced/commit/da87b17c2a384d0f67016f93d729a21efc6445f7))

## [3.3.0](https://github.com/gigerIT/vuetify-date-input-advanced/compare/v3.2.0...v3.3.0) (2026-04-21)


### Features

* add Vuetify-style input color prop ([3c4ae8a](https://github.com/gigerIT/vuetify-date-input-advanced/commit/3c4ae8aab744c8f7d8bad311ad661b540ff1bfc5))
* add week label color customization to advanced date picker ([9d89615](https://github.com/gigerIT/vuetify-date-input-advanced/commit/9d896150954cc9c55bf2e40e888d08bee288f9cf))
* enlarge default advanced date picker day buttons ([f8f3dd4](https://github.com/gigerIT/vuetify-date-input-advanced/commit/f8f3dd4c3c540b28b6d9b5114adc18e74fdc79d8))

## [3.2.0](https://github.com/gigerIT/vuetify-date-input-advanced/compare/v3.1.0...v3.2.0) (2026-04-21)


### Features

* enhance mobile activator behavior for VAdvancedDateInput ([5af7585](https://github.com/gigerIT/vuetify-date-input-advanced/commit/5af75858c23daad2032f382aec61c69c42f1f131))

## [3.1.0](https://github.com/gigerIT/vuetify-date-input-advanced/compare/v3.0.0...v3.1.0) (2026-04-20)


### Features

* introduce selection change origin tracking ([4ce43d3](https://github.com/gigerIT/vuetify-date-input-advanced/commit/4ce43d3815aa433a874a7110f117a36acc16623c))


### Bug Fixes

* **picker:** restore viewport sync for presets and mobile ranges ([2a99e23](https://github.com/gigerIT/vuetify-date-input-advanced/commit/2a99e23f72fa0f128d4bdefbbf66294b22f02e5b))

## [3.0.0](https://github.com/gigerIT/vuetify-date-input-advanced/compare/v2.7.0...v3.0.0) (2026-04-20)


### ⚠ BREAKING CHANGES

* range-mode input behavior now uses split start/end fields with side-specific startFieldProps/endFieldProps and activeField-controlled boundary selection semantics.

### Features

* split range date input fields ([d3e5a55](https://github.com/gigerIT/vuetify-date-input-advanced/commit/d3e5a55bd67d968fea7ef15768a53757917cf5a9))

## [2.7.0](https://github.com/gigerIT/vuetify-date-input-advanced/compare/v2.6.0...v2.7.0) (2026-04-20)


### Features

* **date-picker:** add mobile fullscreen constrained scrolling limit ([f8ef1b1](https://github.com/gigerIT/vuetify-date-input-advanced/commit/f8ef1b13d8d8bb14d8cab7e05f2900e0ae9a2078))
* enhance month navigation and animations ([f347c14](https://github.com/gigerIT/vuetify-date-input-advanced/commit/f347c146a540f0d79ac58d579927291d867e4bc2))

## [2.6.0](https://github.com/gigerIT/vuetify-date-input-advanced/compare/v2.5.0...v2.6.0) (2026-04-20)


### Features

* **date-picker:** enhance navigation constraints with allowed date ranges ([77ca964](https://github.com/gigerIT/vuetify-date-input-advanced/commit/77ca9648761901047a84fb5111ed7e6d1bca40c2))
* **styles:** expose Sass customization entry points ([50c520a](https://github.com/gigerIT/vuetify-date-input-advanced/commit/50c520a1174e2e08b0d9203485010ed13afa89bd))

## [2.5.0](https://github.com/gigerIT/vuetify-date-input-advanced/compare/v2.4.0...v2.5.0) (2026-04-20)


### Features

* **icons:** support official Vuetify icon setups ([95f3f10](https://github.com/gigerIT/vuetify-date-input-advanced/commit/95f3f10f86e63e13855fd8aa805648a9614c54cd))
* **input:** add controlled draft text API ([be39413](https://github.com/gigerIT/vuetify-date-input-advanced/commit/be39413b14ddbea5a596837acc1c7ba3cf5a5bc3))

## [2.4.0](https://github.com/gigerIT/vuetify-date-input-advanced/compare/v2.3.0...v2.4.0) (2026-04-19)


### Features

* **input:** add inputReadonly picker-only mode ([e6c8157](https://github.com/gigerIT/vuetify-date-input-advanced/commit/e6c8157017cdecb78db379af6ec4baa514fa8ec2))

## [2.3.0](https://github.com/gigerIT/vuetify-date-input-advanced/compare/v2.2.0...v2.3.0) (2026-04-19)


### Features

* add Czech and Lithuanian translations ([3e8f487](https://github.com/gigerIT/vuetify-date-input-advanced/commit/3e8f487033fcfe004dacecce6693913da595de68))

## [2.2.0](https://github.com/gigerIT/vuetify-date-input-advanced/compare/v2.1.0...v2.2.0) (2026-04-19)


### Features

* input attribute forwarding ([592af2a](https://github.com/gigerIT/vuetify-date-input-advanced/commit/592af2a0030e5cbeea9f8bf1850ebc054f542ea2))


### Bug Fixes

* auto-register package locale defaults ([05ccc35](https://github.com/gigerIT/vuetify-date-input-advanced/commit/05ccc35aaf9e680269eefa768d26c709e5111afd))

## [2.1.0](https://github.com/gigerIT/vuetify-date-input-advanced/compare/v2.0.0...v2.1.0) (2026-04-17)


### Features

* **date-picker:** add customizable titles ([0ef5119](https://github.com/gigerIT/vuetify-date-input-advanced/commit/0ef511913a9c2312e51261ec0726f24dad92158e))

## [2.0.0](https://github.com/gigerIT/vuetify-date-input-advanced/compare/v1.0.1...v2.0.0) (2026-04-16)


### ⚠ BREAKING CHANGES

* **picker:** remove the unused swipeable prop and swipe composable from the public component API.

### Code Refactoring

* **picker:** split picker composition and remove swipeable prop ([5e620a2](https://github.com/gigerIT/vuetify-date-input-advanced/commit/5e620a22bf0ff1a930182ba25c18c8d6be3df805))

## [1.0.1](https://github.com/gigerIT/vuetify-date-input-advanced/compare/v1.0.0...v1.0.1) (2026-04-03)


### Bug Fixes

* update Vite configuration to externalize peer dependencies by subpath ([7c90c12](https://github.com/gigerIT/vuetify-date-input-advanced/commit/7c90c121c5f9cb4c676ec85c8fb2b7bf172b9046))

## 1.0.0 (2026-04-03)


### Features

* add advanced date input components with and without presets ([2e45aa3](https://github.com/gigerIT/vuetify-date-input-advanced/commit/2e45aa3867d42369f2d738af9a3e0ccb04efd753))
* add disabled prop to VAdvancedDateMonth and enhance date selection handling in VAdvancedDatePicker ([792013d](https://github.com/gigerIT/vuetify-date-input-advanced/commit/792013dad73c29becf97da329dbfef9159b65515))
* add GitHub Actions workflow for automated release process ([1c21b98](https://github.com/gigerIT/vuetify-date-input-advanced/commit/1c21b98ceb08c66bf490e3ec1d746584349549ea))
* add README.md for vuetify-date-input-advanced components ([12b30d3](https://github.com/gigerIT/vuetify-date-input-advanced/commit/12b30d36d7b740c6e64fba3d37f78314a93908a2))
* add ripple effect to date buttons and enhance date picker styles with new variables ([185ec4e](https://github.com/gigerIT/vuetify-date-input-advanced/commit/185ec4e316fc68537a04b1b736c8a2ec7446df9a))
* enhance date handling with firstDayOfWeek support in date components ([acea5a5](https://github.com/gigerIT/vuetify-date-input-advanced/commit/acea5a57e9ba4f074a28dbb9b4c546bd95d6c3aa))
* implement inline dashboard mode in App.vue with advanced date input ([e5fa0f0](https://github.com/gigerIT/vuetify-date-input-advanced/commit/e5fa0f09648e631fb45cef0669e85030fa2e97dd))
* **playground:** enhance App.vue layout with additional examples and live model output ([a401173](https://github.com/gigerIT/vuetify-date-input-advanced/commit/a401173ecae2e346b16cd86ef80dc27c3de12f12))
* polish date picker interactions and document repo ([3727976](https://github.com/gigerIT/vuetify-date-input-advanced/commit/3727976317a03a7f913361ded48c69917df03390))
* replace mobile month paging with vertical scroll ([d182a32](https://github.com/gigerIT/vuetify-date-input-advanced/commit/d182a32109c81b68b9415ab7de8098243985bb96))
* scaffold advanced Vuetify date picker library ([15d8cac](https://github.com/gigerIT/vuetify-date-input-advanced/commit/15d8cacf5f0cd8ff088ce689fdbcfb4f88d0f31b))
* support separate start and end date constraints ([708b70f](https://github.com/gigerIT/vuetify-date-input-advanced/commit/708b70f04038a7efcd0b74b7390256a9a2eaf48a))


### Bug Fixes

* add minWidth prop to VMenu in VAdvancedDateInput and update styles for VAdvancedDatePicker ([82a908d](https://github.com/gigerIT/vuetify-date-input-advanced/commit/82a908d5c47c30381d6457fdbbf069671bdeee1d))
* improve date range hover behavior and add related styles ([f41e0f7](https://github.com/gigerIT/vuetify-date-input-advanced/commit/f41e0f7005ea3f87b1e0b527838c8efa97217919))
* include preselected start day in initial range highlight ([f52fab2](https://github.com/gigerIT/vuetify-date-input-advanced/commit/f52fab2fab8eb6c68db2ec6235bfb0739bf26777))
* keep date range output stable across timezones ([498337a](https://github.com/gigerIT/vuetify-date-input-advanced/commit/498337ad95e24d533b62a3e2218dc34012bd4615))
* keep month nav button state on the clicked control ([124282d](https://github.com/gigerIT/vuetify-date-input-advanced/commit/124282d847b68f56e4c44824dcee9a2e0548c4b8))
* keep month nav fixed during picker slide transitions ([081a367](https://github.com/gigerIT/vuetify-date-input-advanced/commit/081a367cd7aff749ba7b3fb8e033ac6eb5648ed3))
* keep picker navigation within month labels ([6d1b19f](https://github.com/gigerIT/vuetify-date-input-advanced/commit/6d1b19f778a777b31566132c679cdcee4884b315))
* **mobile:** update menu handling in VAdvancedDateInput and App.vue for improved date selection ([4e33f6a](https://github.com/gigerIT/vuetify-date-input-advanced/commit/4e33f6a1cfe10ab85fb662a11b4a9b38c7af7758))
* use fullscreen mobile date dialog ([32d6574](https://github.com/gigerIT/vuetify-date-input-advanced/commit/32d657433f4234e72abba1d229eec4e9371664e2))
