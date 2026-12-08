# PIXEL DAY 날씨 프록시

Node.js 20 이상에서 `node server.mjs`로 실행합니다. 비밀값은 배포 환경의 환경 변수에 등록합니다.

| 변수 | 용도 |
| --- | --- |
| WEATHERAPI_KEY | WeatherAPI.com 무료 요금제 API 키 |
| GOOGLE_WEATHER_KEY | Google Cloud Weather API 키 |
| KMA_SERVICE_KEY | 공공데이터포털에서 발급받은 기상청 API 키. 디코딩된 키 사용 |
| WEATHERAPI_MONTHLY_LIMIT | 이 앱이 사용할 월간 최대 호출 수. 기본값 100000 |
| GOOGLE_WEATHER_MONTHLY_LIMIT | 이 앱이 사용할 월간 최대 호출 수. 기본값 10000 |
| WEATHER_COUNTER_FILE | 재시작 후에도 남는 볼륨 위의 카운터 파일 경로 |
| WEATHER_WEB_ORIGIN | 허용할 웹 출처. 현재 테스트 웹은 https://leejuhee090.github.io |
| PORT | 서버 포트. 기본값 8787 |

카운터는 단일 서버 프로세스용입니다. 여러 인스턴스 운영 시 공유 저장소의 원자적 카운터로 교체해야 합니다. Google 프로젝트를 공유하면 이 서버의 집계에는 다른 앱의 호출이 포함되지 않으므로 전용 프로젝트나 별도 사용량 한도를 적용하세요. 공개 배포 시 호스팅에서 요청 빈도를 제한하고 API 키의 제품·IP 제한을 설정하세요.

웹과 연결할 때는 `pixelday-weather-endpoint` 메타 태그에 공개 HTTPS 엔드포인트를 설정하세요. 예시 URL 형식은 `https://weather.example.com/weather`입니다. 연결 전에 웹 안내와 개인정보 안내의 제공업체를 갱신하세요. 국내 도시 선택은 기상청 대체 조회를 사용합니다. 해외 위치에서는 두 글로벌 제공처가 모두 실패하면 조회 불가로 표시합니다. 키와 quota JSON은 저장소 바깥에 보관하세요.
