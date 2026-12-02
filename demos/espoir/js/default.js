(function(){
    'use strict';
    var agent = navigator.userAgent.toLowerCase(),
        name = navigator.appName,
        browser;
    if(name === 'Microsoft Internet Explorer' || agent.indexOf('trident') > -1 || agent.indexOf('edge/') > -1) {
        browser = 'ie';
        $("body").addClass("msie");
        if(name === 'Microsoft Internet Explorer') {
            agent = /msie ([0-9]{1,}[\.0-9]{0,})/.exec(agent);
            browser += parseInt(agent[1]);
        } else {
            if(agent.indexOf('trident') > -1) {
                browser += 11;
            } else if(agent.indexOf('edge/') > -1) {
                browser = 'edge';
            }
        }
    } else if(agent.indexOf('safari') > -1) {
        if(agent.indexOf('opr') > -1) {
            browser = 'opera';
        } else if(agent.indexOf('chrome') > -1) {
            browser = 'chrome';
        } else {
            browser = 'safari';
        }
    } else if(agent.indexOf('firefox') > -1) {
        browser = 'firefox';
    }
    document.getElementsByTagName('html')[0].className = browser;
}());

/* default */
var $winW = $(window).width();
var $winH = $(window).height();
var scrollTop = $(window).scrollTop();
var _headerTop = $('.w_header').innerHeight();
var _headerHeight = $('#header').innerHeight();
var _footerHeight = $('#footer').innerHeight();
var _mheaderHeight = $('.m_header').innerHeight();
var _fixHeaderY = _headerTop;
var isFix = false;
if (scrollTop > _fixHeaderY + 100) {
	isFix = true;
	$("#wrap").addClass('fixed');
}
var filter = "win16|win32|win64|mac|macintel";
$( document ).ready(function() {
	$('select').selectric();//selectric
	if($("map").length > 0 ) {
		$('img[usemap]').rwdImageMaps(); //모바일 이미지 리사이징 rwdImageMaps.min.js 연동
	};
	if ( navigator.platform  ) {
		if ( filter.indexOf( navigator.platform.toLowerCase() ) < 0 ) {
			$('body').addClass('m_layer');//모바일
			if ($("div").is(".fix_mmBox")){
				$("#container").css("padding-bottom","75px")
			}
		} else {
			$('body').addClass('w_layer');//웹
		}
	};
	var content_min_wh = $winH - _headerHeight - _footerHeight;
	var content_min_mh = $winH - _footerHeight;
	if($winW > 1024 ){
		$("#container").css("min-height",content_min_wh);
	}
	if($winW <= 1024 ){
		//$("#container").css("min-height",content_min_mh);
	}
});

/* fixedHeader */
$(window).scroll(function(){
	scrollTop = $(window).scrollTop();
	if ( scrollTop > _fixHeaderY + 50  ) {
		if(!isFix){
			$("#wrap").addClass('fixed');
			isFix = true;
		}
	} else {
		if(isFix){
			$("#wrap").removeClass('fixed');
			isFix = false;
		}
	}
});

/* header ui */
$(function(){
	//웹 메뉴
	$(".btn_lang").on("click",function(){
		$(this).toggleClass("on");
		if ($(this).hasClass('on')) {
			$(".lang_select").show()
		} else{
			$(".lang_select").hide()
		}
	});
	$(".menu a").on("mouseenter",function(){
		$(this).parents(".menu").addClass("on");
		if($(this).parent(".menu").find('div').hasClass("detph2")){
			$('.nav_box').show();
		}
	});
	$(".menu").on("mouseleave",function(){
		$(this).removeClass("on");
		$('.nav_box').css('display','none');
	});
	//모바일 메뉴
	var $rmenu = $('nav#menu-lnb');
  $rmenu.mmenu({
		classes         : 'mm-fullscreen', //풀화면
		iconPanels : true,
		slidingSubmenus: false,
		hooks: {
	      "openPanel:start": function( $panel ) {
	         console.log( "This panel is now opening: #" + $panel.attr( "id" ) );
	      },
	      "openPanel:finish": function( $panel ) {
	         console.log( "This panel is now opening: #" + $panel.attr( "id" ) );
	      }
	   }
  });
  var API = $("nav#menu-lnb").data( "mmenu" );
  $(".nav_close").click(function() {
    API.close();
  });
  $(".mm-list li.depth1 a").click(function() {
    $(this).toggleClass("act");
    if ($(this).hasClass("act")) {
			$(this).parent(".depth1").find(".m_depth2").stop().slideDown('fast');
		} else{
			$(this).parent(".depth1").find(".m_depth2").stop().slideUp('fast');
		}
  });
});

//모달레이어팝업
function lock_touch(e){
    e.preventDefault();
}
function modalPopup(target){
	rember_sc = $(window).scrollTop();
	$('.modal-content').css("marginTop", 0);
	var $modalContent = $(target).find($('.modal-content'));
	$(target).css({'overflow': 'auto'}).show().addClass('open');
	$(target).focus();
	var $modalContentH = $(target).find($('.modal-content')).outerHeight();
	var $conPos = ($winH / 2) - ($modalContentH / 2);
	$('html').css({'overflow' : 'hidden','height' : $winH});
	if( $winH > $modalContentH ){
		$modalContent.css({marginTop: $conPos});
	} else {
		$modalContent.css({marginTop: 0});
	}
	$("<div class='overlay'></div>").appendTo('#wrap');
	return false;
};

//모달레이어팝업닫기
function modalPopupClose(target){
    //document.removeEventListener('touchmove', lock_touch);
	if (document.removeEventListener) {
		document.removeEventListener('touchmove', lock_touch);
	}
	else {
		document.detachEvent('touchmove', lock_touch);
	}
	$(target).find($('.modal-content')).css('margin-top',0);
	$(target).hide().removeClass('open');
	$(".overlay").remove();
	$('html').css({'overflow' : 'auto','height' : 'auto'});
	$('html, body').scrollTop(rember_sc);
};

//mCustomScrollbar S
function mCScroll(){
	$(window).on("load",function(){
		if ($('body').hasClass('w_layer')) {
			$("body").find(".mCSc , .selectric-scroll").mCustomScrollbar({
				mouseWheelPixels: 150, //스크롤 속도
				advanced:{
					updateOnBrowserResize:true,
					updateOnContentResize:true,
					zIndexBoost:false,
					onDragStart:function() {
						// to avoid any conflicts in drag animations
						container.mCustomScrollbar("stop");
					},
					callbacks:{
		        whileScrolling:function(){
		          $(this).parents(".selectric-wrapper").addClass("selectric-open")
		        }
	    	  },
				}
			})
		} else{
			$(".mCSc").css("overflow-y","auto")
		}
	})
};mCScroll();
function mCScroll_x(){
	$(window).on("load",function(){
		if ($('body').hasClass('w_layer')) {
	  $(".mCSb_x").mCustomScrollbar({
	      axis:"x",
	      advanced:{
	      	updateOnBrowserResize:true,
					updateOnContentResize:true,
					zIndexBoost:true,
					autoExpandHorizontalScroll:true,
						onDragStart:function() {
						// to avoid any conflicts in drag animations
						container.mCustomScrollbar("stop");
					},
	      }
      });
		} else{
			$(".mCSb_x").css("overflow-x","auto")
		}
	});
};mCScroll_x();
//mCustomScrollbar E

/* btn_top */
$(window).scroll(function(){
	if ($("div").hasClass("btn_top")) {
		var srlTop  = $(this).scrollTop();
		var btn_offset = $(".btn_top").offset().top;
		var srl_wh = $(window).height();
		if( srlTop > 800 ){
				$(".btn_top ul").css("display","block");
				if ($winW > 1024) {
					if ($(".fix_scrollWeb").css('bottom') == '0px') {
						$(".btn_top ul").addClass("fixbar")
					} else{
						$(".btn_top ul").removeClass("fixbar")
					}
				} else{
					if ($("div").hasClass("fix_Bottom")) {
						$(".btn_top ul").addClass("fixbar")
					}
				}
			}else{
				$(".btn_top ul").hide();
		}
		if ((srlTop + srl_wh) >= btn_offset) {
			$(".btn_top").addClass("stop");
		} else{
			$(".btn_top").removeClass("stop");
		}
	}
});
$(document).ready(function() {
	var speed = 200; // 스크롤속도
	$(".es_top").on("click touch",function(){
	    $('body, html').stop().animate({scrollTop:0}, speed);
	});
});

// 달력
function date_sch() {
	$(document).ready(function() {
		$('.month li a').bind('click',function ()  {
			event.preventDefault();
			$('.month').find('li').removeClass('act');
			$(this).parents("li").addClass('act');
		});
		if ($('body').hasClass("w_layer")){ //PC 달력
			$( "#start_day, #finish_day" ).datepicker({
				dateFormat: 'yy.mm.dd ',
				prevText: '이전 달',
				nextText: '다음 달',
				monthNames: ['01','02','03','04','05','06','07','08','09','10','11','12'],
				monthNamesShort: ['01','02','03','04','05','06','07','08','09','10','11','12'],
				//dayNames: ['일','월','화','수','목','금','토'],
				//dayNamesShort: ['일','월','화','수','목','금','토'],
				//dayNamesMin: ['일','월','화','수','목','금','토'],
				showMonthAfterYear: true,
				changeMonth: true,
				changeYear: true
			});
		}else{ //모바일 달력
			$(".day_sch").find("input").prop('type', 'date');
		};
	});
}date_sch();

//상세센터 상품 SLIDER S
	function shop_mainSL(){
		$('.shop_pdCenter > ul').slick({
			slidesToShow: 1,
			slidesToScroll: 1,
			infinite: true,
			draggable: false,
			dots: true,
			arrows: false,
			autoplay: true,
			adaptiveHeight: true,
		});
	}shop_mainSL();
//상세센터 상품 SLIDER E
//상품상세 우측 color chip UI S
	function shop_chipSL(){
		var $winW = $(window).width();
		var lis = $(".chip_box li dl dd");
		if($winW <= 640 ){
		  for(var i = 0; i < lis.length; i+=12) {
		    lis.slice(i, i+12).wrapAll("<div class='list_mh'></div>");
		  }
		} else{
			for(var i = 0; i < lis.length; i+=18) {
		    lis.slice(i, i+18).wrapAll("<div class='list_mh'></div>");
		  }
		}
		$('.chip_box > ul dl').slick({
			slidesToShow: 1,
			slidesToScroll: 1,
			infinite: false,
			draggable: true,
			dots: false,
			arrows: true,
			autoplay: false,
			prevArrow :".chip_prev",
	 		nextArrow :".chip_next",
	 		responsive: [
				{
					breakpoint: 1024,
					settings: "unslick"
				}
			]
		});
	}shop_chipSL();

	function mt_btn(){
		$(".chip_opbox li button").bind('click', function () {
			$(this).toggleClass("on");
			if ($(this).hasClass("on")) {
				if ($(".chip_opbox li button").is('.on')) {
					$(".chip_opbox li button").removeClass("on");
					$(this).addClass('on');
				};
				$(this).addClass('on');
			} else {
				$(this).removeClass('on');
			};
		});
		$(".btn_Cmore").bind('click', function () {
				$(".pd_m").stop().fadeTo( "fast", 0 ).slideUp('fast');
				$(".shop_topArea").addClass("view");
				$('.chip_opbox > ul dl').slick({
					slidesToShow: 1,
					slidesToScroll: 1,
					infinite: false,
					draggable: true,
					dots: false,
					arrows: true,
					autoplay: false,
					prevArrow :".chip_prev",
			 		nextArrow :".chip_next",
				});
		});
		$(".btn_Cmore_close").bind('click', function () {
				$(".pd_m").stop().fadeTo( "slow", 1 ).slideDown('fast');
				$(".shop_topArea").removeClass("view");
				$('.chip_opbox > ul dl').slick('unslick');
		});
		if ($(".mt_btn button").prop("disabled") == true){ //품절일때
			var btn_dis = $(".mt_btn").find('button:disabled');
			$(btn_dis).parents("dl").addClass("dis");
		};
		$(".mt_btn button").click(function(){
			if($(this).parents(".mt_select").find(".mt_list").is(":visible")){
				$(this).parents(".mt_select").find(".mt_list").hide();
				$(this).parents(".mt_select").removeClass("act");
			} else{
				$(".mt_select").removeClass("act");
				$(".mt_select").find(".mt_list").hide();
				$(this).parents(".mt_select").find(".mt_list").show();
				$(this).parents(".mt_select").addClass("act")
			}
		});
		$(".mt_list button").on('click',function(){
			var this_box = $(this).parents(".mt_select");
			var select_color = $(this).find('span').css('background');
			var select_text = $(this).text();
			var	isMt_select = $(this).parents(".mt_select");
			$(this).addClass("select");
			if($(this).addClass("select")) {
				if ($(this).parents(".pd_select").hasClass("noFix")) {
					isMt_select.find(".mt_list").hide();
					this_box.removeClass("act");
				} else{
					this_box.find(".mt_btn button").html("<span></span><p></p>");
					var select_view = this_box.find(".mt_btn button").find("span");
					var select_button = this_box.find(".mt_btn button").find("p");
					select_view.css('background',select_color);
					select_button.text(select_text);
					isMt_select.find(".mt_list").hide();
					this_box.removeClass("act");
				}
			}
		});
	}mt_btn();
//상품상세 우측 color chip UI E
//pd_ggImg 상품상세
function ggImg_UI(){
	var pd_ggImg_ea = $(".pd_ggImg li").length;
	if (pd_ggImg_ea <= 1) { //하나일때만
		$(".pd_ggImg li").removeClass().addClass("only_one")
	}

}ggImg_UI();

//상품상세 Web 하단 fix UI S
function sW_listBox(){
	/* fixedHeader */
	if ($("div").is(".fix_scrollWeb")) {
		$(window).scroll(function(){
			var fix_web = $("#shop_topLayer").height();
			if ( scrollTop > fix_web + 50 ) {
				$(".fix_scrollWeb").stop().animate({bottom:'0'},100);
				$("#footer").css("padding-bottom","135px")
				$(".btn_top button").addClass("fixbar")
			} else {
				$(".fix_scrollWeb").stop().animate({bottom:'-120px'},100)
				$(".sW_listBox").removeClass("view");
				$(".btn_sWList").removeClass("on");
				$(".btn_top button").removeClass("fixbar")
			}
		});
	}
	$(".btn_sWList").bind('click', function () {
		$(this).toggleClass("on");
		if ($(this).hasClass("on")) {
			$('.sW_listBox').addClass('view');
		} else {
			$('.sW_listBox').removeClass('view');
		};
	});

	if ($("div").is(".fix_scrollWeb.es_sW2")) {
		$(window).scroll(function(){
			var fix_web = $("#shop_topLayer").height();
			if ( scrollTop > fix_web + 50 ) {
				$(".fix_scrollWeb.es_sW2").stop().animate({bottom:'100px'},100);
				$("#footer").css("padding-bottom","135px")
				$(".btn_top button").addClass("fixbar")
			} else {
				$(".fix_scrollWeb").stop().animate({bottom:'-120px'},100)
				$(".sW_listBox").removeClass("view");
				$(".btn_sWList").removeClass("on");
				$(".btn_top button").removeClass("fixbar")
			}
		});
	}
}sW_listBox();
//상품상세 Web 하단 fix UI E

//fx_buy 상세 모바일 하단 UI S
	$(".fx_buy").on('click',function(){
		$(".fix_mmBox").addClass("open")
	});
	$(".mmClose button").on('click',function(){
		$(".fix_mmBox").removeClass("open")
	});
//fx_buy 상세 모바일 하단 UI E

//상세 옵션선택 팝업 UI S
	function op_tab() {
		$('.optab_slBox > ul').slick({
			slidesToShow: 1,
			slidesToScroll: 1,
			infinite: false,
			draggable: true,
			dots: true,
			arrows: false,
			autoplay: true,
		});
		var $winW = $(window).width();
		var lis = $(".opstep_sl li dl dd");
		if($winW <= 640 ){
			$(".op_tabArea").removeClass("vis_hide").addClass("vis_show"); //모바일일때 web ui 리셋
			$(".op_Cbtn a").bind('click', function () {
				$(".op_changeLayer").removeClass("act");
				$(this).parents('dl').addClass("act");
			});
		  for(var i = 0; i < lis.length; i+=12) {
		    lis.slice(i, i+12).wrapAll("<div class='list_mh'></div>");
		  }
		} else{
			$('.op_tab > li > a').bind('click focusin',function (){});
				$('.op_tab > li').each(function(i){this.i=i}).click(function(){
				var idx = $(this).index();
				$(".op_tab li").removeClass('act');
				$(".op_tabArea").removeClass("vis_show").addClass("vis_hide");
				$(".op_tabArea:eq("+idx+")").removeClass("vis_hide").addClass("vis_show");
				$(this).addClass('act');
			});
			for(var i = 0; i < lis.length; i+=18) {
		    lis.slice(i, i+18).wrapAll("<div class='list_mh'></div>");
		  }
		}
		$('.opstep_sl > ul dl').slick({
			slidesToShow: 1,
			slidesToScroll: 1,
			infinite: false,
			draggable: true,
			dots: false,
			arrows: true,
			autoplay: false,
			prevArrow :".chipOp_prev",
	 		nextArrow :".chipOp_next",
	 		responsive: [
				{
					breakpoint: 768,
				}
			]
		});
	}op_tab();

	function modal_op(){ //옵션선택 팝업 오픈
		modalPopup('.modal_Opstep');
		$('.optab_slBox > ul').slick('destroy'); //상품 sl destroy
		$('.opstep_sl > ul dl').slick('destroy'); //칼라칩 sl destroy
		op_tab(); //칼라칩 sl ui 재구성
	}

	function modal_opClose(){ //옵션선택 팝업 닫기
		$('.optab_slBox > ul').slick('destroy'); //상품 sl destroy
		$('.opstep_sl > ul dl').slick('destroy'); //칼라칩 sl destroy
		modalPopupClose('.modal_Opstep');return false;
	}
//상세 옵션선택 팝업 UI E

function filter_click() { //리스트 필터
	$(".filter_btn").click(function() {
		$(this).toggleClass('act');
	  if($(this).hasClass("act")){
			$('.filter_area').stop().slideDown();
			$(".filter_btn").find('button').text("필터숨기기");
			if($winW <= 768 ){
				$(".chk_state").show();
			}
		}else{
			$(".filter_btn").find('button').text("필터");
		  $('.filter_area').stop().slideUp();
		  if($winW <= 768 ){
				$(".chk_state").hide();
			}
		}
	});
	if($winW <= 768 ){
  	$(".radio_area dt").click(function() {
			$(this).toggleClass("off");
		  if($(this).hasClass("off")){
		  	$(this).parent("dl").find("dd").stop().slideUp();
			}else{
				$(this).parent("dl").find("dd").stop().slideDown();
			}
		});
	}
};filter_click();

function btn_dep() { //리스트 2dep
	$(".btn_dep").click(function() {
		$(".btn_dep").toggleClass('act');
	  if($(this).hasClass("act")){
			$(".select_dep ul").stop().slideDown("fast");
		} else{
			$(".select_dep ul").stop().slideUp("fast");
		}
	});
	$(".select_dep ul").find("a").click(function() {
		var check_this = $(this).text();
		var	ctg_tit = $(".btn_dep");
		$(".select_dep ul li").removeClass("on");
		$(this).parent("li").addClass("on");
	  if($(this).parent("li").hasClass("on")){
			$(".select_dep ul").stop().slideUp("fast");
			$(".btn_dep").removeClass('act');
			ctg_tit.text(check_this);
		}
	});
};btn_dep();

// 리뷰 masonry
function review_list(){
	if($winW >= 640){
		$(function(){
			$(".review_list").masonry({
			  itemSelector: ".review_box",
			  percentPosition: true,
			});
		});
	} else{

	}
};review_list();

function motb_cover(){ //상품 상세 및 MOTB UI
	$(".today_Title button").bind('click', function () {
		var this_box = $(this).parents(".motb_cover");
		var motb_off = this_box.offset();
		this_box.addClass("open");
		$(this_box).find(".today_Title").hide();
		$(this_box).find(".today_open").fadeIn();
		$(this_box).find(".recom_item_area").fadeIn();
		$('body, html').animate({scrollTop:motb_off.top - 100 + "px"}, 300);
	});
	$(".cover_close").bind('click', function () {
		var this_box = $(this).parents(".motb_cover");
		var motb_off = this_box.offset();
		this_box.removeClass("open");
		$(this_box).find(".today_open").hide();
		$(this_box).find(".today_Title").fadeIn();
		$(this_box).find(".recom_item_area").fadeOut();
		$('body, html').animate({scrollTop:motb_off.top - 150 + "px"}, 300);
	});
};motb_cover();

function infoView_dl(){ //상품상세 정보
	$(".infoView").bind('click', function () {
		var this_aco = $(this).parents("li");
			this_aco.toggleClass("on");
			if (this_aco.hasClass("on")) {
				if (this_aco.is('.on')) {
					$(".shop_information > ul > li").removeClass("on");
					this_aco.addClass('on');
				};
				this_aco.addClass('on');
			} else {
				this_aco.removeClass('on');
			};
		});
};infoView_dl();



//html 경우만 작동 하는 퍼블리셔용 js 개발에서 해당 기능 가져가시면 하단에 넣어주세요 퍼블은 화면 UI 동작에 필요합니다
if (!!~location.href.indexOf('.html')) {
	//테마에 대한 폰트 및 스타일 변경
	$(".jh_thema button").on('click',function(){
		 var this_color = $(this).attr('class');
		 $("#shop_topLayer").removeClass();
		 $("#shop_topLayer").addClass(this_color);
		 if ($("#shop_topLayer").is('.tmH_black, .tmH_navy, .tmH_chocolate, .tmH_burgundy, .tmH_wine')){
		 	 $("#shop_topLayer").addClass("ft_w")
		 }
	});

}
