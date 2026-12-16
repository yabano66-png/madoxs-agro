#include <jni.h>
#include <cstdlib>
#include <cstring>
#include <string>
#include <vector>
#include <pthread.h>
#include <unistd.h>
#include <android/log.h>
#include "node.h"

namespace {
int pipe_stdout[2];
int pipe_stderr[2];
pthread_t thread_stdout;
pthread_t thread_stderr;
const char* ADBTAG = "NODEJS-MOBILE";

void redirect_pipe(int fd, int log_level) {
    ssize_t redirect_size;
    char buf[2048];
    while ((redirect_size = read(fd, buf, sizeof(buf) - 1)) > 0) {
        if (buf[redirect_size - 1] == '\n') {
            --redirect_size;
        }
        buf[redirect_size] = '\0';
        __android_log_write(log_level, ADBTAG, buf);
    }
}

void* thread_stderr_func(void*) {
    redirect_pipe(pipe_stderr[0], ANDROID_LOG_ERROR);
    return nullptr;
}

void* thread_stdout_func(void*) {
    redirect_pipe(pipe_stdout[0], ANDROID_LOG_INFO);
    return nullptr;
}

int start_redirecting_stdout_stderr() {
    setvbuf(stdout, nullptr, _IONBF, 0);
    if (pipe(pipe_stdout) != 0) return -1;
    dup2(pipe_stdout[1], STDOUT_FILENO);

    setvbuf(stderr, nullptr, _IONBF, 0);
    if (pipe(pipe_stderr) != 0) return -1;
    dup2(pipe_stderr[1], STDERR_FILENO);

    if (pthread_create(&thread_stdout, nullptr, thread_stdout_func, nullptr) == -1) {
        return -1;
    }
    pthread_detach(thread_stdout);

    if (pthread_create(&thread_stderr, nullptr, thread_stderr_func, nullptr) == -1) {
        return -1;
    }
    pthread_detach(thread_stderr);

    return 0;
}
}  // namespace

extern "C" JNIEXPORT jint JNICALL
Java_com_madox_agro_MainActivity_startNodeWithArguments(
    JNIEnv* env,
    jobject /* this */,
    jobjectArray arguments,
    jstring homeDir,
    jstring tmpDir) {

    const char* home_cstr = env->GetStringUTFChars(homeDir, nullptr);
    if (home_cstr != nullptr) {
        setenv("HOME", home_cstr, 1);
        env->ReleaseStringUTFChars(homeDir, home_cstr);
    }

    const char* tmp_cstr = env->GetStringUTFChars(tmpDir, nullptr);
    if (tmp_cstr != nullptr) {
        setenv("TMPDIR", tmp_cstr, 1);
        env->ReleaseStringUTFChars(tmpDir, tmp_cstr);
    }

    setenv("PORT", "3000", 1);
    setenv("NODE_ENV", "development", 1);

    jsize argument_count = env->GetArrayLength(arguments);
    size_t total_bytes = 0;

    for (jsize i = 0; i < argument_count; ++i) {
        jstring arg = static_cast<jstring>(env->GetObjectArrayElement(arguments, i));
        const char* arg_cstr = env->GetStringUTFChars(arg, nullptr);
        total_bytes += std::strlen(arg_cstr) + 1;
        env->ReleaseStringUTFChars(arg, arg_cstr);
        env->DeleteLocalRef(arg);
    }

    std::vector<char> args_buffer(total_bytes, '\0');
    std::vector<char*> argv(static_cast<size_t>(argument_count), nullptr);

    char* cursor = args_buffer.data();
    for (jsize i = 0; i < argument_count; ++i) {
        jstring arg = static_cast<jstring>(env->GetObjectArrayElement(arguments, i));
        const char* arg_cstr = env->GetStringUTFChars(arg, nullptr);
        size_t len = std::strlen(arg_cstr);
        std::memcpy(cursor, arg_cstr, len);
        cursor[len] = '\0';
        argv[static_cast<size_t>(i)] = cursor;
        cursor += len + 1;
        env->ReleaseStringUTFChars(arg, arg_cstr);
        env->DeleteLocalRef(arg);
    }

    if (start_redirecting_stdout_stderr() == -1) {
        __android_log_write(ANDROID_LOG_ERROR, ADBTAG, "Failed to redirect stdout/stderr to logcat.");
    }

    return static_cast<jint>(node::Start(static_cast<int>(argument_count), argv.data()));
}
